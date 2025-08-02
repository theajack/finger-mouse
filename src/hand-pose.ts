/*
 * @Author: chenzhongsheng
 * @Date: 2025-06-09 16:47:55
 * @Description: Coding something
 */

import str from './base/bundle.min?raw';
new Function(str)();

export const CDN_MIRROR = {
    JSDELIVR: 'https://cdn.jsdelivr.net/npm',
    JSDELIVR_CN: 'https://cdn.jsdmirror.com/npm',
    UNPKG: 'https://unpkg.com'
};

// @ts-ignore
window.__FM_MIRROR__ = CDN_MIRROR.JSDELIVR_CN;

// @ts-ignore
export const mpHands = window.HandPoseBase.mpHands as any;
// @ts-ignore
export const handdetection = window.HandPoseBase.handdetection as any;
// @ts-ignore
export const dat = window.dat as any;