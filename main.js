/**
 * Geometry
 * by Marius Watz.
 *
 * Using sin/cos, blends colors, and draws a series of
 * rotating arcs on the screen.
*/

import ddf.minim.*;

final int COUNT = 150;

float[] pt;
int[] style;

Minim minim;
AudioInput in;
float soundLevel = 0;
float flashIntensity = 0;

void setup() {
  size(1024, 768, P3D);
  background(255);
  //randomSeed(100);  // use this to get the same result each time

  // Initialize audio
  try {
    minim = new Minim(this);
    in = minim.getLineIn(Minim.MONO, 512);
    if (in != null) {
      println("Audio initialized successfully!");
    } else {
      println("Audio input is null");
    }
  } catch (Exception e) {
    println("Audio failed: " + e.getMessage());
    println("Running without sound reactivity");
  }

  pt = new float[6 * COUNT]; // rotx, roty, deg, rad, w, speed
  style = new int[2 * COUNT]; // color, render style

  // Set up arc shapes
  int index = 0;
  for (int i = 0; i < COUNT; i++) {
    pt[index++] = random(TAU); // Random X axis rotation
    pt[index++] = random(TAU); // Random Y axis rotation

    pt[index++] = random(60,80); // Short to quarter-circle arcs
    if (random(100) > 90) {
      pt[index] = floor(random(8,27)) * 10;
    }

    pt[index++] = int(random(2,50)*5); // Radius. Space them out nicely

    pt[index++] = random(4,32); // Width of band
    if (random(100) > 90) {
      pt[index] = random(40,60); // Width of band
    }

    pt[index++] = radians(random(8,25)) / 4; // More dramatic swirling by default

    // Vivid royal purple and pink color scheme
    float prob = random(100);
    if (prob < 40) {
      // Royal purple to deep purple blend
      style[i*2] = colorBlended(random(1), 102,51,153, 75,0,130, 220);
    } else if (prob < 80) {
      // Hot pink to magenta blend
      style[i*2] = colorBlended(random(1), 255,20,147, 255,0,255, 220);
    } else {
      // Pure white accent
      style[i*2] = color(255,255,255, 240);
    }

    style[i*2+1] = floor(random(100)) % 3;
  }
}


void draw() {
  // Analyze audio
  analyzeAudio();
  
  // Background with slight flash
  float bgFlash = flashIntensity * 30;
  background(bgFlash, bgFlash * 0.2, bgFlash * 0.4);

  translate(width/2, height/2, 0);
  rotateX(PI / 6);
  rotateY(PI / 6);
  
  // Only scale when there's actual sound detected
  if (soundLevel > 0) {
    float audioScale = 1.0 + soundLevel * 0.1;
    scale(audioScale);
  }
  
  // Debug display
  fill(255);
  textSize(12);
  text("Sound Level: " + nf(soundLevel, 1, 3), 10, 20);
  if (flashIntensity > 0) {
    text("FLASH: " + nf(flashIntensity, 1, 3), 10, 35);
  }
  if (in == null) {
    text("No audio input", 10, 50);
  }

  int index = 0;
  for (int i = 0; i < COUNT; i++) {
    pushMatrix();
    rotateX(pt[index++]);
    rotateY(pt[index++]);

    // Apply sound-reactive color changes only when sound is present
    color finalColor = style[i*2];
    if (soundLevel > 0.05) {  // Only change colors when sound is clearly detected
      // Blend to white when sound is detected
      float whiteBlend = soundLevel * 0.8;
      float r = red(finalColor);
      float g = green(finalColor);
      float b = blue(finalColor);
      float a = alpha(finalColor);
      
      r = lerp(r, 255, whiteBlend);
      g = lerp(g, 255, whiteBlend);
      b = lerp(b, 255, whiteBlend);
      
      finalColor = color(r, g, b, a);
    }

    if (style[i*2+1] == 0) {
      stroke(finalColor);
      noFill();
      strokeWeight(1);
      arcLine(0, 0, pt[index++], pt[index++], pt[index++]);

    } else if(style[i*2+1] == 1) {
      fill(finalColor);
      noStroke();
      arcLineBars(0, 0, pt[index++], pt[index++], pt[index++]);

    } else {
      fill(finalColor);
      noStroke();
      arc(0, 0, pt[index++], pt[index++], pt[index++]);
    }

    // More dramatic rotation increments for better swirling
    pt[index-5] += pt[index] / 8;
    pt[index-4] += pt[index++] / 16;

    popMatrix();
  }
  
  // Decay flash
  flashIntensity *= 0.9;
}

void analyzeAudio() {
  if (minim == null || in == null) {
    soundLevel = 0;
    return;
  }
  
  // Simple sound level calculation with smoothing
  float rawLevel = 0;
  for (int i = 0; i < in.bufferSize(); i++) {
    rawLevel += abs(in.mix.get(i));
  }
  rawLevel /= in.bufferSize();
  rawLevel = constrain(rawLevel * 50, 0, 1);
  
  // Smooth the sound level to reduce rapid fluctuations
  soundLevel = lerp(soundLevel, rawLevel, 0.3);
  
  // Only register sound above a threshold to avoid baseline noise
  if (soundLevel < 0.05) {
    soundLevel = 0;
  }
  
  // Debug - print sound level when detected
  if (soundLevel > 0.01) {
    println("Sound detected: " + soundLevel);
  }
  
  // Flash on louder sounds
  if (soundLevel > 0.1) {
    flashIntensity = soundLevel;
    println("FLASH! Level: " + soundLevel);
  }
}

// Get blend of two colors
int colorBlended(float fract,
                 float r, float g, float b,
                 float r2, float g2, float b2, float a) {
  return color(r + (r2 - r) * fract,
               g + (g2 - g) * fract,
               b + (b2 - b) * fract, a);
}


// Draw arc line
void arcLine(float x, float y, float degrees, float radius, float w) {
  int lineCount = floor(w/2);

  for (int j = 0; j < lineCount; j++) {
    beginShape();
    for (int i = 0; i < degrees; i++) {  // one step for each degree
      float angle = radians(i);
      vertex(x + cos(angle) * radius,
             y + sin(angle) * radius);
    }
    endShape();
    radius += 2;
  }
}


// Draw arc line with bars
void arcLineBars(float x, float y, float degrees, float radius, float w) {
  beginShape(QUADS);
  for (int i = 0; i < degrees/4; i += 4) {  // degrees, but in steps of 4
    float angle = radians(i);
    vertex(x + cos(angle) * radius,
           y + sin(angle) * radius);
    vertex(x + cos(angle) * (radius+w),
           y + sin(angle) * (radius+w));

    angle = radians(i+2);
    vertex(x + cos(angle) * (radius+w),
           y + sin(angle) * (radius+w));
    vertex(x + cos(angle) * radius,
           y + sin(angle) * radius);
  }
  endShape();
}


// Draw solid arc
void arc(float x, float y, float degrees, float radius, float w) {
  beginShape(QUAD_STRIP);
  for (int i = 0; i < degrees; i++) {
    float angle = radians(i);
    vertex(x + cos(angle) * radius,
           y + sin(angle) * radius);
    vertex(x + cos(angle) * (radius+w),
           y + sin(angle) * (radius+w));
  }
  endShape();
}

void stop() {
  if (in != null) in.close();
  if (minim != null) minim.stop();
  super.stop();
}
