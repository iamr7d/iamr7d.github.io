/* pitute's agents: every face in its picker, in its order, with the tile each one
   sits on there (pitute src/components/agents/agent-face.ts), and a city of its
   own for the night map. Shared by nightmap.js and pitfeat.js. */
(function () {
  "use strict";

  var CAST_TILES = {
    "cast-sage": ["#ffe2c4", "#fff4e3", "#ffd2a8"],
    "cast-nova": ["#c9d6ff", "#f3dcff", "#ffd1ec"],
    "cast-beacon": ["#ffe0cf", "#fff3d6", "#ffc9b8"],
    "cast-vera": ["#e2f4cf", "#f4fbe8", "#cfeab4"],
    "cast-stack": ["#d6e2ff", "#eef3ff", "#c6d4ff"],
    "cast-scout": ["#ffe0e3", "#fff1ea", "#ffd0d8"],
    "cast-muse": ["#e6dcff", "#f6f0ff", "#d8c8ff"],
    "cast-lumi": ["#d9e6ff", "#f7e6ff", "#ffdcef"],
    "cast-sprout": ["#e0f5d2", "#f4fbec", "#cdeebc"],
    "kid-bird": ["#fff0cc", "#fffaea", "#ffe2ad"],
    "kid-puppy": ["#f1d8bd", "#fcefe0", "#e7c4a0"],
    "friend-cat": ["#fcebdd", "#fff6ee", "#f6dcc6"],
    "friend-beagle": ["#f5ede3", "#fdf8f1", "#ebdcc9"],
    "friend-dodo": ["#e4edf5", "#f3f8fc", "#d3e1ee"],
    "friend-professor": ["#e6f0e6", "#f3f9f3", "#d6e6d6"]
  };
  var MESHES = [
    ["#c8a8ff", "#ffb98a", "#ff9fd6"],
    ["#7fdcff", "#c9b8ff", "#8ef0c0"],
    ["#ff8fd0", "#ffb48a", "#fff0a0"],
    ["#86efbe", "#9fe6ff", "#c6f7e0"],
    ["#a7b6ff", "#7fd8ff", "#d7a0ff"],
    ["#ffbe86", "#fff09a", "#ff9ccc"]
  ];

  /* [face, name, city, lon, lat] */
  var LIST = [
    ["cast-sage", "Sage", "Boston", -71.06, 42.36],
    ["cast-nova", "Nova", "Tokyo", 139.69, 35.69],
    ["cast-beacon", "Beacon", "Havana", -82.36, 23.11],
    ["cast-vera", "Vera", "Nairobi", 36.82, -1.29],
    ["cast-stack", "Stack", "Almaty", 76.89, 43.24],
    ["cast-scout", "Scout", "San Francisco", -122.42, 37.77],
    ["cast-muse", "Muse", "Montréal", -73.57, 45.5],
    ["cast-lumi", "Lumi", "Seoul", 126.98, 37.57],
    ["cast-sprout", "Sprout", "São Paulo", -46.63, -23.55],
    ["felt-coder", "Coder", "Bengaluru", 77.59, 12.97],
    ["felt-biologist", "Biologist", "Cape Town", 18.42, -33.92],
    ["felt-historian", "Historian", "Addis Ababa", 38.74, 9.03],
    ["felt-doctor", "Doctor", "Toronto", -79.38, 43.65],
    ["felt-mathematician", "Mathematician", "Moscow", 37.62, 55.76],
    ["felt-artist", "Artist", "Mexico City", -99.13, 19.43],
    ["felt-engineer", "Engineer", "Dhaka", 90.41, 23.81],
    ["felt-journalist", "Journalist", "Cairo", 31.24, 30.04],
    ["animal-fox", "Fox", "Stockholm", 18.07, 59.33],
    ["animal-owl", "Owl", "Oxford", -1.26, 51.75],
    ["animal-panda", "Panda", "Beijing", 116.41, 39.9],
    ["animal-cat", "Cat", "Istanbul", 28.98, 41.01],
    ["animal-penguin", "Penguin", "Santiago", -70.67, -33.45],
    ["animal-bunny", "Bunny", "Perth", 115.86, -31.95],
    ["animal-bear", "Bear", "Vancouver", -123.12, 49.28],
    ["animal-koala", "Koala", "Sydney", 151.21, -33.87],
    ["toy-coder", "Coder", "Singapore", 103.82, 1.35],
    ["toy-scientist", "Scientist", "Casablanca", -7.59, 33.57],
    ["toy-reader", "Reader", "Anchorage", -149.9, 61.22],
    ["toy-explorer", "Explorer", "Lima", -77.04, -12.05],
    ["toy-speaker", "Speaker", "Lagos", 3.38, 6.52],
    ["toy-artist", "Artist", "Buenos Aires", -58.38, -34.6],
    ["toy-graduate", "Graduate", "Ulaanbaatar", 106.91, 47.89],
    ["toy-astronomer", "Astronomer", "Reykjavik", -21.94, 64.15],
    ["kid-bird", "Bird", "Dubai", 55.27, 25.2],
    ["kid-puppy", "Puppy", "Bangkok", 100.5, 13.76],
    ["friend-cat", "Cat", "Jakarta", 106.85, -6.21],
    ["friend-beagle", "Beagle", "Kinshasa", 15.27, -4.44],
    ["friend-dodo", "Dodo", "Port Louis", 57.5, -20.16],
    ["friend-professor", "Professor", "Auckland", 174.76, -36.85]
  ];

  function tile(c) {
    return [
      "radial-gradient(55% 50% at 72% 18%, " + c[1] + " 0%, transparent 72%)",
      "radial-gradient(60% 55% at 18% 82%, " + c[2] + " 0%, transparent 72%)",
      "radial-gradient(45% 45% at 30% 25%, rgba(255,255,255,0.55) 0%, transparent 70%)",
      "radial-gradient(50% 50% at 85% 80%, " + c[1] + " 0%, transparent 70%)",
      "linear-gradient(150deg, " + c[0] + ", " + c[2] + ")"
    ].join(", ");
  }

  window.PITUTE_AGENTS = LIST.map(function (a, i) {
    return {
      face: a[0], name: a[1], city: a[2], at: [a[3], a[4]],
      src: "media/agents/" + a[0] + ".webp?v=183",
      tile: tile(CAST_TILES[a[0]] || MESHES[i % MESHES.length])
    };
  });
})();
