// 월드 전용 접두사로 호스트 HUD와 선택자를 분리합니다.
import "./world.css";

const styles = {
  brand: "mgw-brand",
  buttons: "mgw-buttons",
  crosshair: "mgw-crosshair",
  equipmentCard: "mgw-equipmentCard",
  fallback: "mgw-fallback",
  fps: "mgw-fps",
  help: "mgw-help",
  joystickArea: "mgw-joystickArea",
  joystickBase: "mgw-joystickBase",
  minimap: "mgw-minimap",
  settings: "mgw-settings",
  toolbar: "mgw-toolbar",
  vignette: "mgw-vignette",
  world: "mgw-world",
} as const;
export default styles;
