/* BürokratieBuster – Kolibri oder nicht?
   Vogelbilder und Scherz-Tiere von Wikimedia Commons, freie Lizenzen.
   Lizenz- und Urheberangaben in assets/voegel/LICENSES.md.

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
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "Michelle Lynn Reynolds",
      page: "https://commons.wikimedia.org/wiki/File:Male_Broad-tailed_Hummingbird_1.jpg"
    },
    {
      id: "kolibri-02",
      src: "assets/voegel/kolibri-02.jpg",
      name: "Kolibri",
      latin: "Trochilidae",
      isHummingbird: true,
      kind: "hummingbird",
      license: "Public domain",
      artist: "USFWS Mountain-Prairie",
      page: "https://commons.wikimedia.org/wiki/File:Hovering_Hummingbird_(14900025010).jpg"
    },
    {
      id: "kolibri-03",
      src: "assets/voegel/kolibri-03.jpg",
      name: "Annakolibri",
      latin: "Calypte anna",
      isHummingbird: true,
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "",
      page: "https://commons.wikimedia.org/wiki/File:Anna%27s_Hummingbird_drinking_2005-12-09.JPG"
    },
    {
      id: "kolibri-04",
      src: "assets/voegel/kolibri-04.jpg",
      name: "Grüner Veilchenkolibri",
      latin: "Colibri thalassinus",
      isHummingbird: true,
      kind: "hummingbird",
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
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "Michelle Lynn Reynolds",
      page: "https://commons.wikimedia.org/wiki/File:Male_Broad-tailed_Hummingbird_1.jpg"
    },
    {
      id: "kolibri-06",
      src: "assets/voegel/kolibri-06.jpg",
      name: "Rotrücken-Zimtelfe",
      latin: "Selasphorus rufus",
      isHummingbird: true,
      kind: "hummingbird",
      license: "Public domain",
      artist: "",
      page: "https://commons.wikimedia.org/wiki/File:Selasphorus_rufus1.jpg"
    },
    {
      id: "kolibri-07",
      src: "assets/voegel/kolibri-07.jpg",
      name: "Zwergsternkolibri",
      latin: "Selasphorus calliope",
      isHummingbird: true,
      kind: "hummingbird",
      license: "CC BY 2.0",
      artist: "Michael Woodruff from Spokane, Washington, USA",
      page: "https://commons.wikimedia.org/wiki/File:Stellula_calliope.jpg"
    },
    {
      id: "kolibri-08",
      src: "assets/voegel/kolibri-08.jpg",
      name: "Schwarzkinnkolibri",
      latin: "Archilochus alexandri",
      isHummingbird: true,
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "",
      page: "https://commons.wikimedia.org/wiki/File:Archilochus-alexandri-002.jpg"
    },
    {
      id: "kolibri-09",
      src: "assets/voegel/kolibri-09.jpg",
      name: "Costakolibri",
      latin: "Calypte costae",
      isHummingbird: true,
      kind: "hummingbird",
      license: "Public domain",
      artist: "San Diego Zoo",
      page: "https://commons.wikimedia.org/wiki/File:Hummingbird.jpg"
    },
    {
      id: "kolibri-10",
      src: "assets/voegel/kolibri-10.jpg",
      name: "Blaukehl-Bergjuwel",
      latin: "Lampornis clemenciae",
      isHummingbird: true,
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "Commonnighthawk",
      page: "https://commons.wikimedia.org/wiki/File:Lampornis_clemenciae_(male).jpg"
    },
    {
      id: "kolibri-11",
      src: "assets/voegel/kolibri-11.jpg",
      name: "Feuerkehlkolibri",
      latin: "Panterpe insignis",
      isHummingbird: true,
      kind: "hummingbird",
      license: "CC BY-SA 3.0",
      artist: "Joseph C Boone",
      page: "https://commons.wikimedia.org/wiki/File:Fiery_throated_Hummingbird_JCB.jpg"
    },
    {
      id: "vogel-13",
      src: "assets/voegel/vogel-13.jpg",
      name: "Haussperling",
      latin: "Passer domesticus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Charles J. Sharp",
      page: "https://commons.wikimedia.org/wiki/File:House_sparrow_(Passer_domesticus).jpg"
    },
    {
      id: "vogel-16",
      src: "assets/voegel/vogel-16.jpg",
      name: "Amsel",
      latin: "Turdus merula",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.5",
      artist: "Andreas Trepte",
      page: "https://commons.wikimedia.org/wiki/File:Common_Blackbird.jpg"
    },
    {
      id: "vogel-17",
      src: "assets/voegel/vogel-17.jpg",
      name: "Rauchschwalbe",
      latin: "Hirundo rustica",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Júlio Reis",
      page: "https://commons.wikimedia.org/wiki/File:Hirundo_rustica_perched_lake.jpg"
    },
    {
      id: "vogel-22",
      src: "assets/voegel/vogel-22.jpg",
      name: "Stieglitz",
      latin: "Carduelis carduelis",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Pierre Dalous",
      page: "https://commons.wikimedia.org/wiki/File:Carduelis_carduelis_(2012).jpg"
    },
    {
      id: "vogel-25",
      src: "assets/voegel/vogel-25.jpg",
      name: "Star",
      latin: "Sturnus vulgaris",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY 2.0",
      artist: "Ingrid Taylar",
      page: "https://commons.wikimedia.org/wiki/File:Sturnus_vulgaris_-California-8.jpg"
    },
    {
      id: "vogel-28",
      src: "assets/voegel/vogel-28.jpg",
      name: "Buchfink",
      latin: "Fringilla coelebs",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.0",
      artist: "Bernard DUPONT from FRANCE",
      page: "https://commons.wikimedia.org/wiki/File:Common_Chaffinch_(Fringilla_coelebs)_male_(16591179053).jpg"
    },
    {
      id: "vogel-30",
      src: "assets/voegel/vogel-30.jpg",
      name: "Kornweihe",
      latin: "Circus cyaneus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY 2.0",
      artist: "gailhampshire from Cradley, Malvern, U.K",
      page: "https://commons.wikimedia.org/wiki/File:Hen_Harrier._Circus_cyaneus_-_Flickr_-_gailhampshire.jpg"
    },
    {
      id: "vogel-24",
      src: "assets/voegel/vogel-24.jpg",
      name: "Eisvogel",
      latin: "Alcedo atthis",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.5",
      artist: "Andreas Trepte",
      page: "https://commons.wikimedia.org/wiki/File:Common_Kingfisher_Alcedo_atthis.jpg"
    },
    {
      id: "tier-31",
      src: "assets/voegel/tier-31.jpg",
      name: "Rosaflamingo",
      latin: "Phoenicopterus roseus",
      isHummingbird: false,
      kind: "animal",
      funny: "Rosa, langbeinig, ganz falsch.",
      license: "CC BY-SA 4.0",
      artist: "Shaunak Chitgopkar",
      page: "https://commons.wikimedia.org/wiki/File:Flamingo_at_Sunset.jpg"
    },
    {
      id: "tier-33",
      src: "assets/voegel/tier-33.jpg",
      name: "Hauskatze",
      latin: "Felis catus",
      isHummingbird: false,
      kind: "animal",
      funny: "Definitiv kein Vogel.",
      license: "CC BY-SA 4.0",
      artist: "Basile Morin",
      page: "https://commons.wikimedia.org/wiki/File:Cat_playing_with_a_lizard.jpg"
    },
    {
      id: "tier-34",
      src: "assets/voegel/tier-34.jpg",
      name: "Rotfuchs",
      latin: "Vulpes vulpes",
      isHummingbird: false,
      kind: "animal",
      funny: "Frisst Kolibris, ist aber keiner.",
      license: "CC BY 2.5",
      artist: "Malene Thyssen",
      page: "https://commons.wikimedia.org/wiki/File:R%C3%B8d_r%C3%A6v_(Vulpes_vulpes).jpg"
    },
    {
      id: "tier-35",
      src: "assets/voegel/tier-35.jpg",
      name: "Hausrind",
      latin: "Bos taurus",
      isHummingbird: false,
      kind: "animal",
      funny: "Kein Kolibri. Nicht mal ein Vogel.",
      license: "CC BY-SA 4.0",
      artist: "This Photo was taken by Timothy A. Gonsalves.  Feel free to use my photos, but please ment",
      page: "https://commons.wikimedia.org/wiki/File:Portrait_Brown_Cow_Zanzibar_Oct26_A7CR_15210.jpg"
    },
    {
      id: "vogel-42",
      src: "assets/voegel/vogel-42.jpg",
      name: "Grünfink",
      latin: "Chloris chloris",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Ataraxie",
      page: "https://commons.wikimedia.org/wiki/File:Verdier09.jpg"
    },
    {
      id: "vogel-43",
      src: "assets/voegel/vogel-43.jpg",
      name: "Hausrotschwanz",
      latin: "Phoenicurus ochruros",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 4.0",
      artist: "Kalyan Varma",
      page: "https://commons.wikimedia.org/wiki/File:Black_Redstart_-_Female_DSC_1050.jpg"
    },
    {
      id: "vogel-44",
      src: "assets/voegel/vogel-44.jpg",
      name: "Singdrossel",
      latin: "Turdus philomelos",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.0",
      artist: "Christine Matthews",
      page: "https://commons.wikimedia.org/wiki/File:Song_thrush_(Turdus_philomelos)_-_geograph.org.uk_-_1147789.jpg"
    },
    {
      id: "vogel-45",
      src: "assets/voegel/vogel-45.jpg",
      name: "Kernbeißer",
      latin: "Coccothraustes coccothraustes",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Marek Szczepanek",
      page: "https://commons.wikimedia.org/wiki/File:Coccothraustes_coccothraustes_1_(Marek_Szczepanek).jpg"
    },
    {
      id: "vogel-46",
      src: "assets/voegel/vogel-46.jpg",
      name: "Schwanzmeise",
      latin: "Aegithalos caudatus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.0",
      artist: "Christine Matthews",
      page: "https://commons.wikimedia.org/wiki/File:Long_Tailed_Tit_(Aegithalos_caudatus)_-_geograph.org.uk_-_657237.jpg"
    },
    {
      id: "vogel-48",
      src: "assets/voegel/vogel-48.jpg",
      name: "Wacholderdrossel",
      latin: "Turdus pilaris",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Martin Olsson (mnemo on en/sv wikipedia and commons, martin@minimum.se).",
      page: "https://commons.wikimedia.org/wiki/File:Fieldfare_aka_Turdus_pilaris.jpg"
    },
    {
      id: "vogel-50",
      src: "assets/voegel/vogel-50.jpg",
      name: "Turmfalke",
      latin: "Falco tinnunculus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.5",
      artist: "Andreas Trepte",
      page: "https://commons.wikimedia.org/wiki/File:Common_kestrel_falco_tinnunculus.jpg"
    },
    {
      id: "vogel-51",
      src: "assets/voegel/vogel-51.jpg",
      name: "Bachstelze",
      latin: "Motacilla alba",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0 es",
      artist: "Luis García (Zaqarbal)",
      page: "https://commons.wikimedia.org/wiki/File:Motacilla_alba_alba_(Madrid,_Spain)_10.jpg"
    },
    {
      id: "vogel-52",
      src: "assets/voegel/vogel-52.jpg",
      name: "Girlitz",
      latin: "Serinus serinus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Martin Mecnarowski (http://www.photomecan.eu/)",
      page: "https://commons.wikimedia.org/wiki/File:Serinus_serinus_1_(Martin_Mecnarowski).jpg"
    },
    {
      id: "vogel-53",
      src: "assets/voegel/vogel-53.jpg",
      name: "Kleiber",
      latin: "Sitta europaea",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Mdf",
      page: "https://commons.wikimedia.org/wiki/File:Sitta-carolinensis-001.jpg"
    },
    {
      id: "vogel-54",
      src: "assets/voegel/vogel-54.jpg",
      name: "Haubenmeise",
      latin: "Lophophanes cristatus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Luc Viatour",
      page: "https://commons.wikimedia.org/wiki/File:Lophophanes_cristatus_Luc_Viatour_2.jpg"
    },
    {
      id: "vogel-55",
      src: "assets/voegel/vogel-55.jpg",
      name: "Bergfink",
      latin: "Fringilla montifringilla",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 3.0",
      artist: "Martin Mecnarowski (http://www.photomecan.eu/)",
      page: "https://commons.wikimedia.org/wiki/File:Fringilla_montifringilla_1_(Martin_Mecnarowski).jpg"
    },
    {
      id: "vogel-56",
      src: "assets/voegel/vogel-56.jpg",
      name: "Rohrammer",
      latin: "Emberiza schoeniclus",
      isHummingbird: false,
      kind: "bird",
      license: "CC BY-SA 2.5",
      artist: "Thermos",
      page: "https://commons.wikimedia.org/wiki/File:EmberizaSchoeniclusNaturalHabitat.jpg"
    },
    {
      id: "fine",
      src: "assets/fine.jpg",
      name: "Fine",
      latin: "Homo sapiens mitis",
      isHummingbird: false,
      kind: "animal",
      funny: "Kein Kolibri. Ein Mensch. Und der Grund, warum das hier funktioniert.",
      license: "Privatfoto, mit Erlaubnis",
      artist: "Fine",
      page: ""
    },
  ];

  if (typeof window !== "undefined") window.BB_BIRD = { BIRDS: BIRDS };
})();
