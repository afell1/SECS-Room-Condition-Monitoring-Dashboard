export const ROOM_COLORS = {
    KC243: "#46827C",
    KC267: "#42344F",
    KC269: "#375738",
    KC252: "#825F46",
    KCTEST: "#59183F",
  };
  
  const DEFAULT_ROOM_COLOR = "rgb(100, 100, 100)";
  
  export function roomColor(room) {
    return ROOM_COLORS[room] || DEFAULT_ROOM_COLOR;
  }