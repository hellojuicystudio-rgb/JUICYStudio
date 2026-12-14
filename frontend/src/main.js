import './styles/main.css';
import { initAsciiWavePhysics } from './modules/ascii-waves/index.js';
import { initAuthEvents } from './modules/auth/events.js';
import { initButtonLiquid } from './modules/auth/button-liquid.js';
import { initAuthSubmit } from './modules/auth/submit.js';
import { startInitialSequence } from './modules/loading/index.js';

initAsciiWavePhysics();
initAuthEvents();
initButtonLiquid();
initAuthSubmit();
startInitialSequence();

