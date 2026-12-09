import scene from './scenes/hill.js';
import { boot } from './core/boot.js';

// Thin entry: the scene script owns geometry and path; core owns the rest.
boot(scene, document.querySelector('.slice-stage, .entry-stage'));
