/* ── PlayerPlaylist: el álbum ──
   Edita aquí las canciones del reproductor. Cada entrada tiene:
   id, title, artist, cover (imagen) y audio (mp3).
   Anterior/Siguiente recorren la lista con giro (1→2→3→1).
   Los títulos ya apuntan a los archivos reales; artist aún vacío
   hasta que el usuario lo complete. */

(function () {
  "use strict";

  /* El álbum del reproductor. Cada entrada tiene id, title, artist,
     cover (imagen) y audio (mp3). */
  var SONGS = [
    {
      id: "cosaguapa",
      title: "Cosa Guapa",
      artist: "",
      cover: "img/covers/cover-1.jpg",
      audio: "audio/cosa-guapa.mp3"
    },
    {
      id: "brazilera",
      title: "Brazilera",
      artist: "",
      cover: "img/covers/cover-2.jpg",
      audio: "audio/brazilera.mp3"
    },
    {
      id: "desenfocao",
      title: "Desenfocao",
      artist: "",
      cover: "img/covers/cover-3.jpg",
      audio: "audio/desenfocao.mp3"
    },
    {
      id: "committed",
      title: "Committed",
      artist: "Rauw Alejandro · Pharrell Williams",
      cover: "img/covers/cover-4.jpg",
      audio: "audio/committed.mp3"
    }
  ];

  function normalize(i) {
    if (!SONGS.length) return 0;
    return ((i % SONGS.length) + SONGS.length) % SONGS.length;
  }

  window.PlayerPlaylist = {
    list: SONGS,
    length: SONGS.length,
    normalize: normalize,
    get: function (i) {
      return SONGS[normalize(i)];
    }
  };
})();
