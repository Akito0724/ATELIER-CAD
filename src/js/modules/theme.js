  // .sites-checkout/dist/theme.mjs
  var THEME_KEY = "atelier-cad-theme";
  var ink = { "#090e17": "#e9e1d5", "#17212e": "#fffcf7", "#17232f": "#fffcf7", "#1d2734": "#e6ded3", "#354454": "#c4b6a7", "#506577": "#bdab9c", "#5e7288": "#857367", "#66e0c4": "#a8465c", "#66e0c418": "#b85c6b20", "#6ce0c6": "#a8465c", "#79968f": "#8e6d70", "#7ca9b8": "#8b7894", "#816b42": "#a87540", "#8c9cac": "#b49c8a", "#93a5b8": "#79675b", "#ad6e76": "#b88b8d", "#b6c9d8": "#6b594d", "#c2cbd5": "#6f6056", "#e0e7ef": "#37322f", "#ff7d89": "#b42f48", "#ffaaaa": "#bc5768", "#ffc873": "#976122", "#ffc87315": "#b5833020", "#ffd997": "#78501e", "#d6e3ee": "#37322f", "#eac48d": "#825231", "#8997aa": "#92837a", "#d68888": "#b7616b" };
  function themeColor(color, theme) {
    return theme === "paper" ? ink[color] || color : color;
  }
  function readTheme(storage) {
    try {
      return storage.getItem(THEME_KEY) === "dark" ? "dark" : "paper";
    } catch {
      return "paper";
    }
  }

