import scene from './scenes/diorama.js';
import { boot } from './core/boot.js';

boot(scene, document.querySelector('.slice-stage, .entry-stage'));
