/* eslint-disable object-curly-spacing */
/*
 * @Author: chenzhongsheng
 * @Date: 2023-11-10 17:32:51
 * @Description: Coding something
 */

import {IMouseOptions, MouseMock} from './mouse-mock';
import PointerBase64 from './pointer.img';
import {withResolve} from './shared/util';

export type IFinger = 'index' | 'middle' | 'ring' | 'pinky';

export interface IClientOptions extends IMouseOptions {
    touchThreshold?: number;
    onHandMove?: (x: number, y: number) => void;
    onFingerTouch?: (finger: IFinger, touched: boolean) => void;
    onOriginData?: (data: any) => void;
    onRenderReady?: ()=>void;
    showPointer?: boolean;
}

// http://localhost:1234/?model=mediapipe_hands
export class FingerMouseClient {
    pointer?: HTMLElement;
    private px: number;
    private py: number;
    private width: number;
    private height: number;
    mouse: MouseMock;

    destroy: ()=>void;

    isRenderReady = false;

    private _readyResolve: any;

    ready: Promise<void>;

    // @ts-ignore
    private options: Required<IClientOptions> = {
        touchThreshold: 25,
        onHandMove: () => {},
        onFingerTouch: () => {},
        // onOriginData: () => {},
        onRenderReady: () => {},
        showPointer: true,
    };

    constructor (options: IClientOptions = {}) {
        Object.assign(this.options, options);
        if (this.options.showPointer) {
            this.pointer = this._createPoint();
        }
        this.px = 0;
        this.py = 0;
        this.mouse = new MouseMock(options);

        const {promise, resolve} = withResolve();
        this._readyResolve = resolve;
        this.ready = promise;
    }

    _onReady () {
        this._readyResolve?.();
        this.isRenderReady = true;
        this.options.onRenderReady();
    }

    private _countClientPos (point) {
        const { width, height } = this;

        const rateX = (width - point.x) / width;
        const rateY = point.y / height;

        return { x: rateX * window.innerWidth, y: rateY * window.innerHeight };
    }

    _setSize (width: number, height: number) {
        this.width = width;
        this.height = height;
    }


    _clickState: Record<IFinger, boolean> = {
        index: false,
        middle: false,
        ring: false,
        pinky: false,
    };

    isFingerTouched (finger: IFinger) {
        return this._clickState[finger];
    }

    _receiveHand (hand: any) {
        this.options.onOriginData?.(hand);
        let thumb: {x: number, y: number} = {} as any;
        const fingers: Record<keyof typeof this._clickState, {x: number, y: number}> = {} as any;

        for (const item of hand.keypoints) {
            switch (item.name) {
                case 'thumb_tip': thumb = item; break;
                case 'index_finger_tip': fingers.index = item; break;
                case 'middle_finger_tip': fingers.middle = item; break;
                case 'ring_finger_tip': fingers.ring = item; break;
                case 'pinky_finger_tip': fingers.pinky = item; break;
            }
        }

        if (Object.keys(fingers).length !== 4) return;

        const {x, y} = thumb;

        this.px = this.px === 0 ? x : this.px * 0.4 + x * 0.6;
        this.py = this.py === 0 ? y : this.py * 0.4 + y * 0.6;

        const point = {
            x: this.px,
            y: this.py
        };

        // const p3d = hand.keypoints3D.find(filter);

        // const d1 = countPointDistance2D(index, thumb);
        // const d2 = countPointDistance2D(middle, thumb);

        let isAnyTouch = false;
        for (const key in fingers) {
            const dis = countPointDistance2D(fingers[key], thumb);
            const touched = dis < this.options.touchThreshold;
            if (this._clickState[key] !== touched) {
                this._clickState[key] = touched;
                this.options.onFingerTouch(key as IFinger, touched);
                this.mouse._onFingerTouch(key as IFinger, touched);
            }
            if (touched) {
                isAnyTouch = true;
            }
        }


        // let format = (v) => v.toFixed(5);
        const client = this._countClientPos(point);

        // console.log(`x: ${client.x}, y: ${client.y}`);

        this.options.onHandMove(client.x, client.y);
        this.mouse._onHandMove(client.x, client.y);

        if (this.options.showPointer) {
            this.pointer!.style.left = `${client.x - 5}px`;
            this.pointer!.style.top = `${client.y - 10}px`;
            this.pointer!.style.scale = (isAnyTouch) ? '0.7' : '1';
        }
    }

    private _createPoint () {
        const point = document.createElement('div');
        document.body.appendChild(point);
        point.setAttribute(
            'style',
            `position: fixed;
width: 17px;
height: 26px;
z-index: 1000;
scale: 1;
pointer-events: none;
left: 0px;
background-image: url("${PointerBase64}");
top: 0px;
background-size: 100%;
background-repeat: no-repeat;`
        );
        return point;
    }
}

// 计算两个二维点之间的距离
function countPointDistance2D (p1, p2) {
    if (!p1 || !p2) return 100000;
    const distance = Math.sqrt(
        (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2
    );
    return distance;
}