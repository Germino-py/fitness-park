'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const config=require('../../app/capacitor.config.json');

test('la lecture des scènes longues permet de faire défiler la page sur iPhone',()=>{
  assert.equal(config.ios.scrollEnabled,true);
});

test('la version de test embarque le jeu et garde le fond de lecture au démarrage',()=>{
  assert.equal(config.server,undefined);
  assert.equal(config.webDir,'www');
  for(const surface of [config,config.android,config.ios,config.plugins.SplashScreen]){
    assert.equal(surface.backgroundColor,'#081411');
  }
});
