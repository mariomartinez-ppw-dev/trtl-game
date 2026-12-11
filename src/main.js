import { createTurtleMarker } from './render/turtleMarker.js';

// Increment 01: static scene only. The SVG viewBox is centred on the origin so
// that model coordinates (0, 0) land in the middle of the screen.
const VIEW_SIZE = 100;

const stage = document.getElementById('stage');
stage.setAttribute('viewBox', `${-VIEW_SIZE / 2} ${-VIEW_SIZE / 2} ${VIEW_SIZE} ${VIEW_SIZE}`);
stage.setAttribute('preserveAspectRatio', 'xMidYMid meet');

stage.appendChild(createTurtleMarker());
