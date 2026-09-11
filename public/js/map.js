 
     
      maptilersdk.config.apiKey = mapToken;
        const map = new maptilersdk.Map({
        container: 'map', // container's id or the HTML element to render the map
        style: "streets-v4",
        center:listing.geometry.coordinates, // starting position [lng, lat]
        zoom: 9// starting zoom
      });
      // console.log(coordinates);
      const marker = new maptilersdk.Marker({color:"red"})
      .setLngLat(listing.geometry.coordinates)
      .addTo(map);

// Popup create karo (but don't addTo map directly)
const popup = new maptilersdk.Popup({ offset: 25 })
  .setHTML(`<h3>${listing.title}</h3><p>Exact Location will be  provided after booking</p> `);

// Marker ke saath popup bind karo
marker.setPopup(popup);