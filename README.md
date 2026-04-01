## Geo Feature

### Source documentation

- For the maps: [Carto](https://docs.carto.com)
- For visualization: [deck.gl](https://deck.gl)

### BaseMap Customization

The basemap styles used in this project were sourced from the official Carto basemap styles repository:

[Carto Basemap Styles](https://github.com/CartoDB/basemap-styles/tree/master/mapboxgl)

Local copies of the styles are stored in the project at:

```src/assets/basemap```

Inside this folder you will find JSON files for different themes, for example:

- `dark-matter.json` – Official Dark Matter theme from Carto
- `dark-matter-plain.json` – Custom made Dark Matter theme with only international borders, bodies of water and labels of countries and cities

You can easily switch the basemap by updating the style path in your map initialization:

```js
map = new maplibregl.Map({
  container: "map",
  style: "src/assets/basemap/dark-matter.json", // Or importing it at the top
  interactive: true,
});
```

### Update README.md - test pipeline