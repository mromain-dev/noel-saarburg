/*!
 * This Old Dream : un jeu du studio Infinite Mega Stars.
 * Code du jeu : licence PolyForm Noncommercial 1.0.0.
 * https://polyformproject.org/licenses/noncommercial/1.0.0
 * Required Notice: Copyright (c) 2026 Infinite Mega Stars (https://github.com/mromain-dev/noel-saarburg)
 * Images, musique et textes du jeu : licence CC BY-NC-SA 4.0.
 * https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr
 * Sources : https://github.com/mromain-dev/noel-saarburg
 *
 * Ce fichier contient Phaser (https://phaser.io), sous la licence suivante :
 *
 * The MIT License (MIT)
 * 
 * Copyright (c) 2026 Richard Davey, Phaser Studio Inc.
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
 * FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
 * CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import{a0 as s,ar as i,as as o,at as t,H as n,W as l,au as g,a3 as p,av as c,h as u,n as b,j as v,k as d,l as w,o as h,q as m,u as f,v as k,w as x,x as E,y as T,z as O,A as S,D as j,E as q,G as C,I as L,J as R}from"./TitreScene-svftPnmq.js";const y=Object.assign({"../assets/titre/lettre-00.png":R,"../assets/titre/lettre-01.png":L,"../assets/titre/lettre-02.png":C,"../assets/titre/lettre-03.png":q,"../assets/titre/lettre-04.png":j,"../assets/titre/lettre-05.png":S,"../assets/titre/lettre-06.png":O,"../assets/titre/lettre-07.png":T,"../assets/titre/lettre-08.png":E,"../assets/titre/lettre-09.png":x,"../assets/titre/lettre-10.png":k,"../assets/titre/lettre-11.png":f,"../assets/titre/lettre-12.png":m,"../assets/titre/lettre-13.png":h,"../assets/titre/lettre-14.png":w,"../assets/titre/lettre-15.png":d,"../assets/titre/lettre-16.png":v});for(const e of["pointerdown","pointerup","touchstart","touchend","click","keydown"])window.addEventListener(e,()=>s.debloquer(),{passive:!0,capture:!0});class A extends u{constructor(){super("chargement-titre")}preload(){this.load.image("titre-nebuleuse",b);for(const[a,r]of Object.entries(y))this.load.image(`titre-${a.split("/").pop()}`,r)}create(){this.scene.start("titre")}}const _=new i({type:g,parent:"game",width:l,height:n,backgroundColor:"#02030c",pixelArt:!0,banner:!1,scale:{mode:t.NONE,autoCenter:t.CENTER_BOTH,autoRound:!1},input:{activePointers:3},scene:[A,o]});new URLSearchParams(window.location.search).has("test")&&Object.assign(window,{__game:_,__audio:s,__musique:p});c(_);
