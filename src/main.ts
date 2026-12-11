import './styles/tokens.css';
import './styles/main.css';
import { initCoastalMotion } from './client/motion';
import { initNav } from './client/nav';
import { initReservationForm } from './client/reservation';
import { initReveal } from './client/reveal';
import { initCoastalScene } from './client/sceneEligibility';

initCoastalMotion();
initNav();
initReveal();
initReservationForm();
initCoastalScene();
