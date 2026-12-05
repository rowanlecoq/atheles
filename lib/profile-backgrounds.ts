export const PROFILE_BACKGROUNDS = [
  { id: "gold",     label: "gold",     swatch: "linear-gradient(135deg,#f5d858 0%,#d4b060 30%,#8a5e20 65%,#2a1500 100%)" },
  { id: "water",    label: "ocean",    swatch: "linear-gradient(135deg,#40e8ff 0%,#0898d8 38%,#043c78 68%,#011020 100%)" },
  { id: "tropical", label: "tropical", swatch: "linear-gradient(135deg,#ff6a38 0%,#00d4bc 35%,#ffcc35 65%,#ff8820 100%)" },
  { id: "midnight", label: "midnight", swatch: "linear-gradient(135deg,#b040ff 0%,#5820e0 35%,#2808b0 65%,#040012 100%)" },
  { id: "sunset",   label: "sunset",   swatch: "linear-gradient(135deg,#a020f0 0%,#f03890 40%,#ff8028 75%,#300210 100%)" },
] as const;

export type ProfileBackgroundId = typeof PROFILE_BACKGROUNDS[number]["id"];
