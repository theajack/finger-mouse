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

import * as params from './shared/params';
import {isMobile} from './shared/util';
import {Client, IClientOptions} from './client';


const fingerLookupIndices = {
    thumb: [0, 1, 2, 3, 4],
    indexFinger: [0, 5, 6, 7, 8],
    middleFinger: [0, 9, 10, 11, 12],
    ringFinger: [0, 13, 14, 15, 16],
    pinky: [0, 17, 18, 19, 20],
}; // for rendering each finger as a polyline

export interface ICameraOptions extends IClientOptions {
    showCamera?: boolean;
    fingerColor?: string;
    touchedFingerColor?: string;
    lineColor?: string;
    whichHand?: 'left'|'right';
    onRenderReady?: ()=>void;
}

export class Camera {
    static instance: Camera;
    private video: HTMLVideoElement;
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private client: Client;
    
    private isRenderReady = false;
    // @ts-ignore
    private options: Required<ICameraOptions> = {
        showCamera: false,
        fingerColor: 'Red',
        touchedFingerColor: 'Green',
        lineColor: 'White',
        whichHand: 'right',
        onRenderReady: () => {}
    };

    constructor (options: ICameraOptions = {}) {
        if (Camera.instance) {
            return Camera.instance;
        }
        Object.assign(this.options, options);
        this.video = document.createElement('video');
        this.canvas = document.createElement('canvas');
        this.client = new Client(options);
        this.ctx = this.canvas.getContext('2d')!;
        document.body.appendChild(this.canvas);
        this.canvas.setAttribute('style', `
        position: fixed;
        left: 0;
        opacity: 0.5;
        top: 0;
        width: 100%;
        height: 100%;
        z-index: 100000000;
        pointer-events: none;
      `);
        Camera.instance = this;
    }

    /**
   * Initiate a Camera instance and wait for the camera stream to be ready.
   * @param cameraParam From app `STATE.camera`.
   */
    static async setupCamera (cameraParam, options: ICameraOptions = {}) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error(
                'Browser API navigator.mediaDevices.getUserMedia not available'
            );
        }

        const {targetFPS, sizeOption} = cameraParam;
        const $size = params.VIDEO_SIZE[sizeOption];
        const videoConfig = {
            audio: false,
            video: {
                facingMode: 'user',
                // Only setting the video to a specified size for large screen, on
                // mobile devices accept the default size.
                width: isMobile() ? params.VIDEO_SIZE['360 X 270'].width : $size.width,
                height: isMobile()
                    ? params.VIDEO_SIZE['360 X 270'].height
                    : $size.height,
                frameRate: {
                    ideal: targetFPS,
                },
            },
        };

        const stream = await navigator.mediaDevices.getUserMedia(videoConfig);

        const camera = new Camera(options);
        camera.video.srcObject = stream;

        await new Promise((resolve) => {
            camera.video.onloadedmetadata = () => {
                resolve(camera.video);
            };
        });

        camera.video.play();

        const videoWidth = camera.video.videoWidth;
        const videoHeight = camera.video.videoHeight;
        camera.video.width = videoWidth;
        camera.video.height = videoHeight;

        camera.canvas.width = videoWidth;
        camera.canvas.height = videoHeight;
        camera.client.setSize(videoWidth, videoHeight);
        camera.ctx.translate(camera.video.videoWidth, 0);
        camera.ctx.scale(-1, 1);

        return camera;
    }

    initResize () {
        const debounce = (func, wait) => {
            let timeout;
            return function executedFunction (...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        };

        window.addEventListener(
            'resize',
            debounce(() => {
                this.canvas.width = this.video.videoWidth;
                this.canvas.height = this.video.videoHeight;
                this.client.setSize(this.video.videoWidth, this.video.videoHeight);
            }, 200)
        );
    }

    drawCtx () {
        if (!this.isRenderReady) {
            this.options.onRenderReady();
            this.isRenderReady = true;
        }
        this.ctx.clearRect(0, 0, this.video.videoWidth, this.video.videoHeight);
        if (this.options.showCamera) {
            this.ctx.drawImage(
                this.video,
                0,
                0,
                this.video.videoWidth,
                this.video.videoHeight
            );
        }
    }

    /**
   * Draw the keypoints on the video.
   * @param hands A list of hands to render.
   */
    drawResults (hands) {

        // ! 此处是镜像，所以需要左右反转一下
        const useHand = hands.length === 1 ? hands[0] :
            hands.find(item => item.handedness === 'Left');
        
        if (useHand?.keypoints != null) {
            this.client.receiveHand(useHand);
            this.drawKeypoints(useHand.keypoints);
        }
    }

    /**
   * Draw the keypoints on the video.
   * @param keypoints A list of keypoints.
   * @param handedness Label of hand (either Left or Right).
   */
    drawKeypoints (keypoints) {
        const keypointsArray = keypoints;
        // console.log(keypointsArray);

        this.ctx.strokeStyle = this.options.lineColor;
        this.ctx.lineWidth = params.DEFAULT_LINE_WIDTH;

        const state = this.client._clickState;

        for (let i = 0; i < keypointsArray.length; i++) {
            const keypoint = keypointsArray[i];
            const y = keypoint.x;
            const x = keypoint.y;

            let isTouched = false;
            switch (keypoint.name) {
                case 'index_finger_tip': isTouched = state.index; break;
                case 'middle_finger_tip': isTouched = state.middle; break;
                case 'ring_finger_tip': isTouched = state.ring; break;
                case 'pinky_finger_tip': isTouched = state.pinky; break;
            }

            this.ctx.fillStyle = isTouched ? this.options.touchedFingerColor : this.options.fingerColor;

            this.drawPoint(x - 2, y - 2, 3);
        }

        const fingers = Object.keys(fingerLookupIndices);
        for (let i = 0; i < fingers.length; i++) {
            const finger = fingers[i];
            const points = fingerLookupIndices[finger].map((idx) => keypoints[idx]);
            this.drawPath(points, false);
        }
    }

    drawPath (points, closePath) {
        const region = new Path2D();
        region.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            const point = points[i];
            region.lineTo(point.x, point.y);
        }

        if (closePath) {
            region.closePath();
        }
        this.ctx.stroke(region);
    }

    drawPoint (y, x, r) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, r, 0, 2 * Math.PI);
        this.ctx.fill();
    }
}
