/*
 * Gallery a rotazione.
 * La griglia mostra sempre 6 foto (2 righe x 3 colonne). Se in data/gallery.yml
 * ce ne sono di più, ogni pochi secondi UN riquadro a caso sfuma su una foto
 * che non è già visibile: i cambi sono sfalsati e mai contemporanei.
 * La rotazione si ferma quando la gallery è fuori schermo, quando il mouse è
 * sopra una foto, quando è aperto l'ingrandimento e se l'utente ha chiesto
 * al sistema di ridurre le animazioni.
 */
(function () {
	var INTERVAL = 2000; // ms tra un cambio e il successivo
	var FADE = 1100;     // ms di ciascuna metà della dissolvenza (uguale al CSS)

	var gallery = document.querySelector('.gallery[data-rotate="true"]');
	var dataEl = document.getElementById('gallery-pictures');
	if (!gallery || !dataEl) return;
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var pictures;
	try { pictures = JSON.parse(dataEl.textContent); } catch (e) { return; }

	var slots = Array.prototype.slice.call(gallery.querySelectorAll('article'));
	var visible = false, hovering = false, lastSlot = -1, timer = null;

	function shown() {
		return slots.map(function (s) { return s.querySelector('a.image').getAttribute('href'); });
	}

	function random(n) { return Math.floor(Math.random() * n); }

	function swap() {
		var modal = gallery.querySelector('.modal');
		if (!visible || hovering || (modal && modal.classList.contains('visible'))) return;

		// riquadro a caso, diverso dall'ultimo cambiato e non già in transizione
		var free = [];
		slots.forEach(function (s, k) {
			if (k !== lastSlot && !s.classList.contains('is-swapping')) free.push(k);
		});
		if (!free.length) return;
		var i = free[random(free.length)];
		lastSlot = i;

		// foto a caso tra quelle non visibili
		var current = shown();
		var pool = pictures.filter(function (p) { return current.indexOf(p.image) === -1; });
		if (!pool.length) return;
		var pic = pool[random(pool.length)];

		var slot = slots[i];
		var link = slot.querySelector('a.image');
		var img = link.querySelector('img');

		// precarica, poi dissolvenza: esce la vecchia, entra la nuova
		var next = new Image();
		next.onload = function () {
			slot.classList.add('is-swapping');
			setTimeout(function () {
				img.src = pic.thumb;
				img.alt = pic.title || '';
				link.setAttribute('href', pic.image);
				slot.querySelector('.caption h3').textContent = pic.title || '';
				slot.querySelector('.caption p').textContent = pic.content || '';
				slot.querySelector('.caption .button').textContent = pic.button || '';
				slot.classList.remove('is-swapping');
			}, FADE);
		};
		next.src = pic.thumb;
	}

	function start() { if (!timer) timer = setInterval(swap, INTERVAL); }
	function stop() { clearInterval(timer); timer = null; }

	gallery.addEventListener('mouseover', function (e) { hovering = !!e.target.closest('article'); });
	gallery.addEventListener('mouseleave', function () { hovering = false; });

	if ('IntersectionObserver' in window) {
		new IntersectionObserver(function (entries) {
			visible = entries[0].isIntersecting;
			visible ? start() : stop();
		}, { threshold: 0.2 }).observe(gallery);
	} else {
		visible = true;
		start();
	}
})();
