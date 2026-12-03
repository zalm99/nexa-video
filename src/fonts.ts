import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/orbitron/600.css";
import "@fontsource/orbitron/900.css";
import "@fontsource/jetbrains-mono/700.css";
import { continueRender, delayRender } from "remotion";

// Tunggu font termuat sebelum frame pertama difoto.
const handle = delayRender("Memuat font");
Promise.all(
  ['800 60px "Baloo 2"', '600 30px "Baloo 2"', '900 100px "Orbitron"', '600 30px "Orbitron"', '700 60px "JetBrains Mono"'].map((f) =>
    document.fonts.load(f),
  ),
)
  .then(() => continueRender(handle))
  .catch(() => continueRender(handle));
