/* BürokratieBuster – Kolibri oder nicht?
   Vogelbilder von Wikimedia Commons, freie Lizenzen. Die Lizenz- und
   Urheberangaben stehen in LICENSES.md im selben Ordner.

   Klassisches Browser-Skript: stellt window.BB_BIRD bereit. */

(function () {
  "use strict";

  var BIRDS = [
    {
      id: "kolibri-01",
      src: "assets/voegel/kolibri-01.jpg",
      name: "Rubinkehlkolibri",
      latin: "Archilochus colubris",
      isHummingbird: true,
      license: "CC BY 3.0",
      artist: "Joe Schneid, Louisville, Kentucky",
      page: "https://commons.wikimedia.org/wiki/File:RubyThroatedHummingbird(Crop).jpg"
    },
    {
      id: "kolibri-02",
      src: "assets/voegel/kolibri-02.jpg",
      name: "Kolibri",
      latin: "Trochilidae",
      isHummingbird: true,
      license: "CC BY-SA 4.0",
      artist: "Togzhan Ibrayeva",
      page: "https://commons.wikimedia.org/wiki/File:Hummingbird_in_search_for_nectar.jpg"
    },
    {
      id: "kolibri-03",
      src: "assets/voegel/kolibri-03.jpg",
      name: "Annakolibri",
      latin: "Calypte anna",
      isHummingbird: true,
      license: "CC BY 2.0",
      artist: "Kevin Cole from Pacific Coast, USA (en:User:Kevinlcole)",
      page: "https://commons.wikimedia.org/wiki/File:Anna%27s_Hummingbird_-_male_flying.jpg"
    },
    {
      id: "kolibri-04",
      src: "assets/voegel/kolibri-04.jpg",
      name: "Grüner Veilchenkolibri",
      latin: "Colibri thalassinus",
      isHummingbird: true,
      license: "Public domain",
      artist: "jons2 at pdphoto.org",
      page: "https://commons.wikimedia.org/wiki/File:Green_Violetear_(Colibri_thalassinus).jpg"
    },
    {
      id: "kolibri-05",
      src: "assets/voegel/kolibri-05.jpg",
      name: "Breitschwanzkolibri",
      latin: "Selasphorus platycercus",
      isHummingbird: true,
      license: "CC BY-SA 3.0",
      artist: "Michelle Lynn Reynolds",
      page: "https://commons.wikimedia.org/wiki/File:Male_Broad-tailed_Hummingbird_1.jpg"
    },
    {
      id: "spatz-01",
      src: "assets/voegel/spatz-01.jpg",
      name: "Haussperling",
      latin: "Passer domesticus",
      isHummingbird: false,
      license: "CC BY-SA 3.0",
      artist: "Diliff",
      page: "https://commons.wikimedia.org/wiki/File:House_Sparrow,_England_-_May_09.jpg"
    },
    {
      id: "meise-01",
      src: "assets/voegel/meise-01.jpg",
      name: "Kohlmeise",
      latin: "Parus major",
      isHummingbird: false,
      license: "CC BY-SA 2.5",
      artist: "Darkone",
      page: "https://commons.wikimedia.org/wiki/File:Great_Tit_(Parus_major)_1.jpg"
    },
    {
      id: "rotkehlchen-01",
      src: "assets/voegel/rotkehlchen-01.jpg",
      name: "Rotkehlchen",
      latin: "Erithacus rubecula",
      isHummingbird: false,
      license: "CC BY 2.0",
      artist: "Arjan Haverkamp",
      page: "https://commons.wikimedia.org/wiki/File:Erithacus_rubecula_-Netherlands-8.jpg"
    },
    {
      id: "amsel-01",
      src: "assets/voegel/amsel-01.jpg",
      name: "Amsel",
      latin: "Turdus merula",
      isHummingbird: false,
      license: "CC BY-SA 2.5",
      artist: "Andreas Trepte",
      page: "https://commons.wikimedia.org/wiki/File:Common_Blackbird.jpg"
    },
    {
      id: "schwalbe-01",
      src: "assets/voegel/schwalbe-01.jpg",
      name: "Rauchschwalbe",
      latin: "Hirundo rustica",
      isHummingbird: false,
      license: "CC BY 2.5",
      artist: "Malene Thyssen",
      page: "https://commons.wikimedia.org/wiki/File:Landsvale.jpg"
    },
    {
      id: "specht-01",
      src: "assets/voegel/specht-01.jpg",
      name: "Buntspecht",
      latin: "Dendrocopos major",
      isHummingbird: false,
      license: "Public domain",
      artist: "kallerna",
      page: "https://commons.wikimedia.org/wiki/File:Dendrocopos_major_on_ripped_pig_kallerna.jpg"
    },
    {
      id: "eule-01",
      src: "assets/voegel/eule-01.jpg",
      name: "Uhu",
      latin: "Bubo bubo",
      isHummingbird: false,
      license: "CC BY 3.0",
      artist: "siehe Quelle",
      page: "https://commons.wikimedia.org/wiki/File:Bubo_bubo.jpg"
    },
  ];

  if (typeof window !== "undefined") window.BB_BIRD = { BIRDS: BIRDS };
})();
