/*
 * @Author: chenzhongsheng
 * @Date: 2024-08-12 17:51:34
 * @Description: Coding something
 */
import './global.d';

import {initFingerMouse, CDN_MIRROR} from '../src/index';

// import {initFingerMouse, CDN_MIRROR} from '../npm';

initFingerMouse({
    // cdnMirror: CDN_MIRROR.JSDELIVR,
    // cdnMirror: CDN_MIRROR.UNPKG,
    whichHand: 'right',
    onRenderReady () {
        console.log('render ready');
    },
    onFingerTouch (finger, touched) {
        console.log('onFingerTouch', finger, touched);
    },
    onMouseDown (e) {
        console.log('onMouseDown', e);
    },
    onMouseUp (e) {
        console.log('onMouseUp', e);
    },
    // disableDefaultAction: true,
    
    // showCamera: true,
    // showHandSkeleton: false,
    // showOriginPointer: true,
    // showPointer: true,
    // showPanel: true,
}).then(client => {
    window.client = client;
    console.log(client);


    client.ready.then(() => {
        console.log('client ready2');
    });
});


initFingerMouse({
    
}).then(client => {
    console.log(client);
    
});

console.log('111');