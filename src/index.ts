/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */

// import Base from './base/bundle.min';


// console.log(Base);
import {mpHands, handdetection} from './hand-pose';

import {Camera, ICameraOptions} from './camera';
import {setupDatGui} from './option-panel';
import {STATE} from './shared/params';
import {setBackendAndEnvFlags, withResolve} from './shared/util';
import {FingerMouseClient} from './client';

export {CDN_MIRROR} from './hand-pose';


let detector: any, camera: Camera;
let rafId: any;

async function createDetector () {
    switch (STATE.model) {
        case handdetection.SupportedModels.MediaPipeHands:
            const runtime = STATE.backend.split('-')[0];
            if (runtime === 'mediapipe') {
                return handdetection.createDetector(STATE.model, {
                    runtime,
                    modelType: STATE.modelConfig.type,
                    maxHands: STATE.modelConfig.maxNumHands,
                    // @ts-ignore
                    solutionPath: window.__FM_MIRROR__ + `/@mediapipe/hands@${mpHands.VERSION}`,
                });
            } else if (runtime === 'tfjs') {
                return handdetection.createDetector(STATE.model, {
                    runtime,
                    modelType: STATE.modelConfig.type,
                    maxHands: STATE.modelConfig.maxNumHands,
                });
            }
    }
}

async function checkGuiUpdate () {
    if (STATE.isTargetFPSChanged || STATE.isSizeOptionChanged) {
        camera = await Camera.setupCamera(STATE.camera);
        STATE.isTargetFPSChanged = false;
        STATE.isSizeOptionChanged = false;
    }

    if (STATE.isModelChanged || STATE.isFlagChanged || STATE.isBackendChanged) {
        STATE.isModelChanged = true;

        window.cancelAnimationFrame(rafId);

        if (detector != null) {
            detector.dispose();
        }

        if (STATE.isFlagChanged || STATE.isBackendChanged) {
            await setBackendAndEnvFlags(STATE.flags, STATE.backend);
        }

        try {
            // @ts-ignore
            detector = await createDetector(STATE.model);
        } catch (error) {
            detector = null;
            alert(error);
        }

        STATE.isFlagChanged = false;
        STATE.isBackendChanged = false;
        STATE.isModelChanged = false;
    }
}

async function renderResult () {
    if (camera.video.readyState < 2) {
        await new Promise((resolve) => {
            camera.video.onloadeddata = () => {
                resolve(camera.video);
            };
        });
    }

    let hands = null as any;

    // Detector can be null if initialization failed (for example when loading
    // from a URL that does not exist).
    if (detector != null) {
    // FPS only counts the time it takes to finish estimateHands.

        // Detectors can throw errors, for example when using custom URLs that
        // contain a model that doesn't provide the expected output.
        try {
            hands = await detector.estimateHands(camera.video, {
                flipHorizontal: false,
            });
        } catch (error) {
            detector.dispose();
            detector = null;
            alert(error);
        }
    }

    camera.drawCtx();

    // The null check makes sure the UI is not in the middle of changing to a
    // different model. If during model change, the result is from an old model,
    // which shouldn't be rendered.
    if (hands && hands.length > 0 && !STATE.isModelChanged) {
    // console.log(hands);
        camera.drawResults(hands);
    }
}

async function renderPrediction () {
    await checkGuiUpdate();

    if (!STATE.isModelChanged) {
        await renderResult();
    }

    rafId = requestAnimationFrame(renderPrediction);
}

let initialized = false;
let cameraPromise: Promise<FingerMouseClient>;

export async function initFingerMouse (options: ICameraOptions & {
    showOriginPointer?: boolean;
    showPanel?: boolean;
    cdnMirror?: string;
} = {}) {
    if (initialized) {
        console.warn('HandMouse already initialized');
        return cameraPromise;
    }
    
    const {promise, resolve} = withResolve();
    cameraPromise = promise;
    initialized = true;

    if (options.cdnMirror) {
        // @ts-ignore
        window.__FM_MIRROR__ = options.cdnMirror;
    }

    let css = '';

    if (options.showOriginPointer !== true) {
        css += 'html, html * {cursor: none !important;}';
    }
    if (options.showPanel !== true) {
        css += '.dg.ac{display: none !important;}';
    }
    if (css) {
        const style = document.createElement('style');
        style.innerHTML = css;
        document.head.appendChild(style);
    }
    // Gui content will change depending on which model is in the query string.
    // const urlParams = new URLSearchParams(window.location.search);
    await setupDatGui({model: 'mediapipe_hands'});
    camera = await Camera.setupCamera(STATE.camera, options);
    await setBackendAndEnvFlags(STATE.flags, STATE.backend);
    detector = await createDetector();
    renderPrediction();
    resolve(camera.client);
    return camera.client;
}


// initFingerMouse({
//     onRenderReady () {
//         console.log('render ready');
//     }
// });