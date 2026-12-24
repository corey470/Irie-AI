export function rideEstimate({route, direction, hours}, {routes,hourlyRate,hourlyMinimum,maxHours}) {
  if (route === 'hourly') {
    const duration = Number(hours);
    return Number.isInteger(duration) && duration >= hourlyMinimum && duration <= maxHours ? hourlyRate * duration : null;
  }
  const trip = routes.find(item=>item.code===route);
  return trip?.fare == null ? null : trip.fare * (direction === 'return' ? 2 : 1);
}

// Kept DOM-only so the same controls run in React, HTML export and the
// editable offline build. All state belongs to this page instance.
export function mountRideJourney(root, estimate, rules, feed) {
  const abort = new AbortController();
  const signal = abort.signal;
  const route = root.querySelector('[data-estimate-route]');
  const direction = root.querySelector('[data-estimate-direction]');
  const hours = root.querySelector('[data-estimate-hours]');
  const vehicle = root.querySelector('[data-estimate-vehicle]');
  const total = root.querySelector('[data-estimate-total]');
  const notes = root.querySelector('[data-trip-notes]');
  const labels = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const selectMap = value => {
    root.querySelectorAll('button[data-route]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.route===value)));
    root.querySelectorAll('[data-map-line]').forEach(line=>line.classList.toggle('is-active',line.dataset.mapLine===value));
    root.querySelectorAll('[data-route-description]').forEach(row=>{row.hidden=row.dataset.routeDescription!==value});
  };
  function update() {
    if (!route) return;
    const hourly = route.value === 'hourly';
    direction.closest('label').hidden = hourly;
    hours.closest('label').hidden = !hourly;
    const fare = estimate({route:route.value,direction:direction.value,hours:hours.value},rules);
    total.textContent = fare == null ? 'Custom quote' : 'From '+labels.format(fare);
    notes.textContent = [route.selectedOptions[0].textContent,
      hourly ? hours.value+' hours' : direction.selectedOptions[0].textContent,
      vehicle.selectedOptions[0].textContent].join(' · ');
    if (!hourly) selectMap(route.value);
  }
  root.addEventListener('click',event=>{
    const routeButton = event.target.closest('button[data-route]');
    if (routeButton) {
      selectMap(routeButton.dataset.route);
      if (route) {
        route.value = routeButton.dataset.route;
        update();
      }
    }
    const fleetButton = event.target.closest('button[data-fleet-choice]');
    if (fleetButton) {
      const choice = fleetButton.dataset.fleetChoice;
      root.querySelectorAll('[data-fleet-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button===fleetButton)));
      root.querySelectorAll('[data-vehicle]').forEach(card=>{card.hidden=choice!=='all'&&card.dataset.vehicle!==choice});
      if (vehicle) {
        vehicle.value = choice==='all' ? '' : choice;
        update();
      }
    }
  },{signal});
  [route,direction,hours,vehicle].filter(Boolean).forEach(input=>input.addEventListener('change',update,{signal}));
  update();

  const reviews = root.querySelector('[data-rider-reviews]');
  if (reviews && window.location.protocol !== 'file:') {
    fetch(feed,{credentials:'omit',referrerPolicy:'no-referrer',signal})
      .then(response=>response.ok ? response.json() : null)
      .then(data=>{
        if (signal.aborted || !Array.isArray(data?.latestReviews)) return;
        const fragment = document.createDocumentFragment();
        for (const entry of data.latestReviews.filter(entry=>typeof entry?.body==='string' && entry.body.trim()).slice(0,3)) {
          const figure = document.createElement('figure');
          const quote = document.createElement('blockquote');
          quote.textContent = entry.body.slice(0,650);
          const caption = document.createElement('figcaption');
          caption.textContent = typeof entry.displayName==='string' && entry.displayName.trim()
            ? entry.displayName.slice(0,100) : 'Anonymous rider';
          figure.append(quote,caption);
          fragment.append(figure);
        }
        reviews.replaceChildren(fragment);
      }).catch(()=>{ /* The official review link remains available. */ });
  }
  return () => abort.abort();
}
