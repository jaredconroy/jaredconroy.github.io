import {render} from 'preact';
import './styles/global.css';
import {App} from './app/App';

// Project pages own their scroll position inside .view-container. Letting the
// browser restore the document's previous scroll offset can briefly place the
// whole app below its intended start before that inner scroller is initialized.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

render(<App/>,document.getElementById('app')!);

import "./styles/refinements.css";

import "./styles/roles.css";

import './styles/afroman.css';

import './styles/sleds.css';
import './styles/layout.css';

import './styles/typography.css';

import './styles/geometry.css';
import './styles/compact.css';
import './styles/folders.css';

import './styles/design.css';
import './styles/records.css';
import './styles/illustration.css';
import './styles/artwork-previews.css';
import './styles/chapters.css';
import './styles/project-scroll.css';
import './styles/overlays.css';
