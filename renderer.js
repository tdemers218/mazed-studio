// The main thread supplies the fully encoded maze so this worker never reads PNGs.
importScripts("maze.js");
self.onmessage = ({ data, ports }) => {
  BACK_MAZE = data.ink;
  BACK_BG = data.paper;
  ports[0].postMessage(renderLabyrinthBack(data.maze, data.style));
};
