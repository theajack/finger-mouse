/*
 * @Author: chenzhongsheng
 * @Date: 2025-06-05 18:56:15
 * @Description: Coding something
 */
import type {IFinger} from './client';

const buttonMap = {
    index: 0,
    middle: 2,
    ring: 1,
};
export interface IMouseMoveEvent {
    clientX: number,
    clientY: number,
    preventDefault: () => void,
}

export interface IMouseEvent extends IMouseMoveEvent {
    target: HTMLElement,
    button: 0|1|2,
}

export interface IMouseOptions {
    enabled?: boolean;
    disableDefaultAction?: boolean;
    onMouseDown?: (e: IMouseEvent) => void;
    onMouseUp?: (e: IMouseEvent) => void;
    onMouseMove?: (e: IMouseMoveEvent) => void;
}

export class MouseMock {

    private clientX = 0;
    private clientY = 0;
    private isIndexDown = false;
    private isMiddleDown = false;
    private scrollEl: HTMLElement|null = null;

    private options: Required<IMouseOptions> = {
        enabled: true,
        disableDefaultAction: false,
        onMouseDown: () => {},
        onMouseUp: () => {},
        onMouseMove: () => {},
    };

    constructor (options: IMouseOptions = {}) {
        Object.assign(this.options, options);
    }

    onHandMove (x: number, y: number) {
        if (!this.options.enabled) return;
        const prevY = this.clientY;
        this.clientY = y;
        this.clientX = x;
        if (this.scrollEl && !this.options.disableDefaultAction) {
            this.scrollElement(this.scrollEl, (prevY - y) * 2);
        }
        this.options.onMouseMove({
            clientX: x,
            clientY: y,
            preventDefault: () => {},
        });
    }

    onHandTouch (finger: IFinger, touched: boolean) {
        if (!this.options.enabled) return;
        const el = document.elementFromPoint(this.clientX, this.clientY) as HTMLElement;
        if (finger === 'index') {
            this.isIndexDown = touched;
            if (touched && this.isMiddleDown) {
                this.scrollEl = this.findScrollElement(el);
                return;
            } else {
                this.scrollEl = null;
            }
        } else if (finger === 'middle') {
            this.isMiddleDown = touched;
            if (touched && this.isIndexDown) {
                this.scrollEl = this.findScrollElement(el);
                return;
            } else {
                this.scrollEl = null;
            }
        }
        if (el && !this.options.disableDefaultAction) {
            if (touched && finger === 'index') {
                el.click();
            }
        }
        const event: IMouseEvent = {
            clientX: this.clientX,
            clientY: this.clientY,
            button: buttonMap[finger],
            target: el,
            preventDefault: () => {},
        };
        this.options[touched ? 'onMouseDown' : 'onMouseUp'](event);
    }


    private scrollElement (el: HTMLElement, offset: number) {
        // console.log('scrollElement', el, offset);
        el.scrollTop += offset;

    }

    private findScrollElement (el: HTMLElement): HTMLElement {
        if (!el) return document.body;
        if (el.tagName === 'HTML') {
            return el;
        }
        if (el.scrollHeight > el.clientHeight) {
            return el;
        }
        return this.findScrollElement(el.parentElement as HTMLElement);
    }
}