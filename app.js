const API_KEY = "146a87a7f277c35ffe84238eb561512d";

const MOVIES = [
  {
    id: 1,
    title: "Inception",
    year: 2010,
    genre: "Sci-Fi",
    rating: 8.8,
    overview:
      "A thief who steals corporate secrets through dream-sharing technology is given the task of planting an idea.",
    tagline: "Your mind is the scene of the crime.",
  },
  {
    id: 2,
    title: "Interstellar",
    year: 2014,
    genre: "Sci-Fi",
    rating: 8.6,
    overview:
      "A team of explorers travel through a wormhole in space to ensure humanity's survival.",
    tagline: "Mankind was born on Earth. It was never meant to die here.",
  },
  {
    id: 3,
    title: "In Bruges",
    year: 2008,
    genre: "Crime",
    rating: 7.9,
    overview:
      "Hitman Ray and his partner await orders in Bruges, Belgium after a job gone wrong.",
    tagline: "Shoot first. Sightsee later.",
  },
];

const GENRES = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  27: "Horror",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
};

class SearchComponent {
  constructor() {
    this.searchInput = document.getElementById("search-input");
    this.resultList = document.getElementById("result-list");
    this.detailPanel = document.getElementById("detail-panel");
    this.searchWrap = document.getElementById("search-wrap");
    this.template = document.getElementById("result-template");

    this.activeIndex = -1;
    this.activeElement = null;
    this.cache = new Map();
    this.debounceTimer = null;
    this.controller = null;
    this.showEmptyState();

    this.searchInput.addEventListener("input", () => {
      clearTimeout(this.debounceTimer);

      this.debounceTimer = setTimeout(() => {
        const query = this.searchInput.value.trim();

        if (this.cache.has(query)) {
          this.renderResults(this.cache.get(query), query);
          return;
        }
        this.search(query);
      }, 300);
    });
    this.searchInput.addEventListener("keydown", (e) => {
      const items = this.resultList.querySelectorAll(".result-item");

      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.activeIndex = Math.min(this.activeIndex + 1, items.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.activeIndex = Math.max(this.activeIndex - 1, 0);
      } else if (e.key === "Enter") {
        if (this.activeIndex >= 0) {
          items[this.activeIndex].click();
        }
        return;
      } else {
        return;
      }

      items.forEach((item) => item.classList.remove("active"));
      items[this.activeIndex].classList.add("active");
      items[this.activeIndex].scrollIntoView({ block: "nearest" });
    });

    document.querySelector(".logo").addEventListener("click", () => {
      this.searchInput.value = "";
      this.resultList.innerHTML = "";
      this.detailPanel.innerHTML = "";
      this.activeElement = null;
      this.activeIndex = -1;
    });
  }

  async showDetail(movie, element) {
    console.log("movie id:", movie.id);

    if (this.activeElement) {
      this.activeElement.classList.remove("active");
    }
    this.activeElement = element;
    element.classList.add("active");

    const id = movie.id;

    const [detailsRes, creditsRes, videosRes] = await Promise.allSettled([
      fetch(`https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}`),
      fetch(
        `https://api.themoviedb.org/3/movie/${id}/credits?api_key=${API_KEY}`,
      ),
      fetch(
        `https://api.themoviedb.org/3/movie/${id}/videos?api_key=${API_KEY}`,
      ),
    ]);

    const details =
      detailsRes.status === "fulfilled" ? await detailsRes.value.json() : null;

    const credits =
      creditsRes.status === "fulfilled" ? await creditsRes.value.json() : null;

    const videos =
      videosRes.status === "fulfilled" ? await videosRes.value.json() : null;

    this.detailPanel.innerHTML = "";

    if (details && details.backdrop_path) {
      const backdrop = document.createElement("div");
      backdrop.className = "detail-backdrop";
      backdrop.style.backgroundImage = `url(https://image.tmdb.org/t/p/w1280${details.backdrop_path})`;
      this.detailPanel.appendChild(backdrop);
    }

    if (details) {
      const title = document.createElement("h2");
      title.textContent = details.title;

      const tagline = document.createElement("p");
      tagline.textContent = details.tagline;
      tagline.className = "tagline";

      const overview = document.createElement("p");
      overview.textContent = details.overview;
      overview.className = "overview";

      this.detailPanel.appendChild(title);
      this.detailPanel.appendChild(tagline);
      this.detailPanel.appendChild(overview);
    }

    if (credits) {
      const castTitle = document.createElement("h3");
      castTitle.textContent = "Cast";

      const cast = document.createElement("p");
      cast.textContent = credits.cast
        .slice(0, 5)
        .map((c) => c.name)
        .join(", ");

      this.detailPanel.appendChild(castTitle);
      this.detailPanel.appendChild(cast);
    }

    if (videos) {
      const trailer = videos.results.find(
        (v) => v.type === "Trailer" && v.site === "YouTube",
      );
      const videoTitle = document.createElement("h3");
      videoTitle.textContent = "Trailer";
      this.detailPanel.appendChild(videoTitle);

      if (trailer) {
        const btn = document.createElement("a");
        btn.href = `https://www.youtube.com/watch?v=${trailer.key}`;
        btn.target = "_blank";
        btn.textContent = "▶  Watch Trailer";
        btn.className = "trailer-btn";
        this.detailPanel.appendChild(btn);
      } else {
        const noTrailer = document.createElement("p");
        noTrailer.textContent = "No trailer available";
        this.detailPanel.appendChild(noTrailer);
      }
    }
  }

  renderResults(movies, query = "") {
    const frag = new DocumentFragment();
    movies.forEach((movie) => {
      const clone = this.template.content.cloneNode(true);
      const titleEl = clone.querySelector(".result-title");
      titleEl.appendChild(this.buildHighlight(movie.title, query));
      const genre = GENRES[movie.genre_ids?.[0]] ?? "N/A";
      clone.querySelector(".result-meta").textContent =
        `${movie.release_date?.slice(0, 4)} · ${genre}`;
      clone.querySelector(".result-rating").textContent =
        `★ ${movie.vote_average?.toFixed(1)}`;
      const poster = clone.querySelector(".result-poster");
      if (movie.poster_path) {
        const img = document.createElement("img");
        img.src = `https://image.tmdb.org/t/p/w92${movie.poster_path}`;
        img.alt = movie.title;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.borderRadius = "4px";
        poster.innerHTML = "";
        poster.appendChild(img);
      }
      const item = clone.querySelector(".result-item");
      item.addEventListener("click", () => {
        this.showDetail(movie, item);
      });
      frag.appendChild(clone);
    });

    this.resultList.innerHTML = "";
    this.resultList.appendChild(frag);

    document.getElementById("result-count").textContent =
      `${movies.length} found`;
  }

  async search(query) {
    if (this.controller) {
      this.controller.abort();
    }

    this.controller = new AbortController();

    const url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;

    try {
      this.searchWrap.dataset.loading = "true";
      const response = await fetch(url, { signal: this.controller.signal });
      const data = await response.json();
      this.cache.set(query, data.results);
      this.renderResults(data.results, query);
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("Fetch Failed:", err);
    } finally {
      this.searchWrap.dataset.loading = "false";
    }
  }

  buildHighlight(title, query) {
    const container = document.createElement("span");
    if (!query) {
      container.textContent = title;
      return container;
    }

    const idx = title.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) {
      container.textContent = title;
      return container;
    }

    const before = document.createTextNode(title.slice(0, idx));
    const match = document.createElement("span");

    match.className = "highlight";
    match.textContent = title.slice(idx, idx + query.length);
    const after = document.createTextNode(title.slice(idx + query.length));
    container.appendChild(before);
    container.appendChild(match);
    container.appendChild(after);
    return container;
  }
  showEmptyState() {
    this.detailPanel.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const icon = document.createElement("div");
    icon.textContent = "🎬";
    icon.style.fontSize = "48px";
    icon.style.marginBottom = "16px";
    const msg = document.createElement("p");
    msg.textContent = "Search for a movie to get started";
    empty.appendChild(icon);
    empty.appendChild(msg);
    this.detailPanel.appendChild(empty);
  }
}
new SearchComponent();
