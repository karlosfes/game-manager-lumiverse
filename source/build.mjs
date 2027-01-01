import { build } from "esbuild";
import { readFileSync } from "node:fs";
const read = name => readFileSync(name, "utf8");
const shared = { bundle: true, target: "es2022", legalComments: "inline", charset: "utf8" };
// Compile the same rules for the Spindle worker, substituting only the
// presentation layer. The factory owns one isolated copy per execution.
const rules = await build({ ...shared, entryPoints:["host/workerGame.js"], platform:"neutral",
    format:"iife",globalName:"rules",write:false,plugins:[{name:"worker-ui",setup(b) {
        b.onResolve({filter:/\/(?:statusBubble|diceBubble|combatBubble|messageDom|soundFx|characterCreator)\.js$/},()=>({path:process.cwd()+"/host/workerUI.js"}));
    }}]});
const workerFactory = `export async function executeGame(host,event) {
    const toastr = Object.fromEntries(["info","warning","error","success"].map(k=>[k,msg=>host.effect("notice",k,[msg])]));
    ${rules.outputFiles[0].text}
    return rules.execute(host,event);
}`;
await build({ ...shared, entryPoints: ["backend.js"], platform: "neutral", format: "esm", outfile: "../dist/backend.js",
    plugins:[{name:"worker-rules",setup(b) {
        b.onResolve({filter:/^worker-rules$/},({path})=>({path,namespace:"worker"}));
        b.onLoad({filter:/.*/,namespace:"worker"},()=>({contents:workerFactory}));
    }}]});

// Wrap the rules in a factory at build time. Their module-level queues,
// timers and swipe history belong to one chat instance only.
const game = await build({ ...shared, entryPoints: ["host/game.js"], platform: "browser",
    format: "iife", globalName: "engine", loader: { ".html": "text" }, write: false });
const factory = `export function createGame(host, $, notify) {
    const toastr = Object.fromEntries(["info", "warning", "error", "success"].map(k => [k, msg => notify(msg,k)]));
    ${game.outputFiles[0].text}
    return engine.start(host);
}`;

const fa = "node_modules/@fortawesome/fontawesome-free/";
const font = readFileSync(fa + "webfonts/fa-solid-900.woff2").toString("base64");
const icons = JSON.parse(read(fa + "metadata/icon-families.json"));
let fontStyle = `@font-face{font-family:GMIcons;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:900;font-display:swap}
:where(#gm_host,#gm_tools,.gm_message) :is(.fa-solid,.fas,.fa-regular,.fa){font:900 1em/1 GMIcons;font-size:inherit;display:inline-block;text-align:center}`;
for (const [name, icon] of Object.entries(icons)) {
    if (!icon.familyStylesByLicense.free.some(s => s.style === "solid")) continue;
    const selectors = [name, ...(icon.aliases?.names || [])].map(n => ".fa-" + n);
    fontStyle += `\n:where(#gm_host,#gm_tools,.gm_message) :is(${selectors.join(",")})::before{content:"\\${icon.unicode}"}`;
}
const styles = [fontStyle, read("style.css").replaceAll(".menu_button.", "#gm_host .menu_button."), read("host/lumi.css")].join("\n");
await build({ ...shared, entryPoints: ["frontend.js"], platform: "browser", format: "esm", outfile: "../dist/frontend.js",
    plugins: [{name:"game", setup(b) {
        b.onResolve({filter:/^game-(factory|styles)$/}, ({path}) => ({path,namespace:"game"}));
        b.onLoad({filter:/.*/,namespace:"game"}, ({path}) => ({
            contents: path === "game-factory" ? factory : "export default " + JSON.stringify(styles)
        }));
    }}]
});
