export function drawYourSonWarrior(ctx, x, y, f, moving, onGround, hovering) {
    // === Cape (drawn first, ragged trailing edges) ===
    ctx.fillStyle = '#181826';
    // main body of cape behind torso, slung over right shoulder
    ctx.fillRect(x + 22, y + 9, 9, 30);
    ctx.fillRect(x + 25, y + 14, 8, 28);
    // ragged hem at the bottom
    ctx.fillRect(x + 22, y + 39, 3, 6);
    ctx.fillRect(x + 26, y + 39, 3, 8);
    ctx.fillRect(x + 30, y + 37, 3, 6);
    // cape highlight stripe
    ctx.fillStyle = '#2c2c40';
    ctx.fillRect(x + 27, y + 14, 2, 22);

    // === Body / shirt ===
    ctx.fillStyle = '#FF6B6B';            // red shirt (kept from kid look)
    ctx.fillRect(x + 5, y + 10, 20, 15);
    // shading
    ctx.fillStyle = '#cc4040';
    ctx.fillRect(x + 5, y + 10, 4, 15);

    // === Shorts ===
    ctx.fillStyle = '#1a1f3a';            // darker shorts to fit the warrior vibe
    ctx.fillRect(x + 5, y + 25, 20, 12);

    // === Brown belt + pouch ===
    ctx.fillStyle = '#5a3a1f';
    ctx.fillRect(x + 5, y + 24, 20, 3);
    ctx.fillStyle = '#a0a0a8';            // silver buckle
    ctx.fillRect(x + 13, y + 24, 4, 3);
    ctx.fillStyle = '#3a240f';            // pouch
    ctx.fillRect(x + 7, y + 27, 4, 4);

    // === Diagonal chest harness with blue gem ===
    ctx.fillStyle = '#5a3a1f';
    ctx.fillRect(x + 7, y + 12, 17, 2);
    ctx.fillRect(x + 11, y + 14, 14, 2);
    // gem
    ctx.fillStyle = '#3da9ff';
    ctx.fillRect(x + 14, y + 14, 4, 4);
    ctx.fillStyle = '#a0d8ff';            // gem highlight
    ctx.fillRect(x + 14, y + 14, 2, 2);
    ctx.fillStyle = '#1762a8';            // gem deep tone
    ctx.fillRect(x + 16, y + 16, 2, 2);

    // === Head (kid face) ===
    ctx.fillStyle = '#FFE4B5';
    ctx.fillRect(x + 8, y, 14, 12);

    // === Shaggy hair (kept blond but darker streak for grit) ===
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x + 6, y - 2, 18, 8);
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(x + 7, y - 1, 16, 5);
    ctx.fillStyle = '#FFD700';
    // a few defiant tufts
    ctx.fillRect(x + 8, y - 4, 2, 3);
    ctx.fillRect(x + 12, y - 5, 2, 4);
    ctx.fillRect(x + 17, y - 4, 2, 3);
    ctx.fillRect(x + 21, y - 3, 2, 3);

    // === Eyepatch over right eye (viewer's right) with strap ===
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(x + 16, y + 3, 5, 4);    // patch
    ctx.fillRect(x + 9, y + 1, 12, 1);    // strap across forehead
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x + 17, y + 4, 3, 2);    // patch shading

    // === Visible left eye (viewer's left) ===
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 11, y + 4, 3, 3);
    ctx.fillStyle = '#3da9ff';
    ctx.fillRect(x + 12, y + 5, 2, 2);
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(x + 12, y + 5, 1, 2);

    // === Diagonal red scar over the eye ===
    ctx.fillStyle = '#a83030';
    ctx.fillRect(x + 11, y + 2, 1, 1);
    ctx.fillRect(x + 12, y + 3, 1, 1);
    ctx.fillRect(x + 13, y + 4, 1, 1);
    ctx.fillRect(x + 14, y + 5, 1, 1);
    ctx.fillRect(x + 15, y + 7, 1, 1);

    // small mouth
    ctx.fillStyle = '#7a3030';
    ctx.fillRect(x + 14, y + 9, 3, 1);

    // === Spiked shoulder pauldron (right shoulder = our left side) ===
    ctx.fillStyle = '#2a2a36';
    ctx.fillRect(x + 3, y + 9, 9, 8);
    ctx.fillStyle = '#4a4a58';
    ctx.fillRect(x + 4, y + 10, 7, 3);
    // metal spikes pointing up
    ctx.fillStyle = '#b0b0bc';
    ctx.fillRect(x + 4, y + 5, 2, 5);
    ctx.fillRect(x + 7, y + 4, 2, 6);
    ctx.fillRect(x + 10, y + 6, 2, 4);
    // dark spike tips
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x + 4, y + 5, 2, 2);
    ctx.fillRect(x + 7, y + 4, 2, 2);
    ctx.fillRect(x + 10, y + 6, 2, 2);

    // === Arms / Gauntlets (dark armored) ===
    ctx.fillStyle = '#2a2a36';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 1, y + 14, 5, 12);
            ctx.fillRect(x + 24, y + 16, 5, 10);
        } else {
            ctx.fillRect(x + 1, y + 16, 5, 10);
            ctx.fillRect(x + 24, y + 14, 5, 12);
        }
    } else {
        ctx.fillRect(x + 1, y + 14, 5, 12);
        ctx.fillRect(x + 24, y + 14, 5, 12);
    }
    // gauntlet metal trim
    ctx.fillStyle = '#7a7a88';
    ctx.fillRect(x + 1, y + 21, 5, 1);
    ctx.fillRect(x + 24, y + 21, 5, 1);
    // knuckle studs
    ctx.fillStyle = '#b0b0bc';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 2, y + 24, 1, 1);
            ctx.fillRect(x + 4, y + 24, 1, 1);
            ctx.fillRect(x + 25, y + 24, 1, 1);
            ctx.fillRect(x + 27, y + 24, 1, 1);
        }
    } else {
        ctx.fillRect(x + 2, y + 24, 1, 1);
        ctx.fillRect(x + 4, y + 24, 1, 1);
        ctx.fillRect(x + 25, y + 24, 1, 1);
        ctx.fillRect(x + 27, y + 24, 1, 1);
    }

    // === Legs (skin tone) ===
    ctx.fillStyle = '#FFE4B5';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 8, y + 37, 6, 6);
            ctx.fillRect(x + 16, y + 39, 6, 4);
        } else {
            ctx.fillRect(x + 8, y + 39, 6, 4);
            ctx.fillRect(x + 16, y + 37, 6, 6);
        }
    } else {
        ctx.fillRect(x + 8, y + 37, 6, 6);
        ctx.fillRect(x + 16, y + 37, 6, 6);
    }

    // === Battle-worn boots (black + silver buckles) ===
    ctx.fillStyle = '#0a0a0a';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 6, y + 43, 9, 8);
            ctx.fillRect(x + 16, y + 46, 9, 5);
        } else {
            ctx.fillRect(x + 6, y + 46, 9, 5);
            ctx.fillRect(x + 16, y + 43, 9, 8);
        }
    } else {
        ctx.fillRect(x + 6, y + 43, 9, 8);
        ctx.fillRect(x + 16, y + 43, 9, 8);
    }
    // silver strap across each boot
    ctx.fillStyle = '#b0b0bc';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 6, y + 46, 9, 2);
            ctx.fillRect(x + 16, y + 48, 9, 1);
        } else {
            ctx.fillRect(x + 6, y + 48, 9, 1);
            ctx.fillRect(x + 16, y + 46, 9, 2);
        }
    } else {
        ctx.fillRect(x + 6, y + 46, 9, 2);
        ctx.fillRect(x + 16, y + 46, 9, 2);
    }
    // boot toe shine
    ctx.fillStyle = '#3a3a44';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 12, y + 49, 3, 1);
            ctx.fillRect(x + 22, y + 50, 3, 1);
        } else {
            ctx.fillRect(x + 12, y + 50, 3, 1);
            ctx.fillRect(x + 22, y + 49, 3, 1);
        }
    } else {
        ctx.fillRect(x + 12, y + 49, 3, 1);
        ctx.fillRect(x + 22, y + 49, 3, 1);
    }

    // === Spear (right hand) ===
    let handX = x + 26;
    let handY = y + 18;
    if (moving && onGround && (f === 1 || f === 3)) handY = y + 16;
    // shaft
    ctx.fillStyle = '#5a3a1f';
    ctx.fillRect(handX, handY - 22, 2, 26);
    ctx.fillStyle = '#8a5a2a';
    ctx.fillRect(handX, handY - 22, 1, 26);
    // grip wrap
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(handX - 1, handY - 4, 4, 2);
    ctx.fillRect(handX - 1, handY - 18, 4, 2);
    // arrowhead (silver)
    ctx.fillStyle = '#9a9aaa';
    ctx.beginPath();
    ctx.moveTo(handX + 1, handY - 28);
    ctx.lineTo(handX - 1, handY - 22);
    ctx.lineTo(handX + 3, handY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dcdce4';
    ctx.fillRect(handX, handY - 27, 1, 5);

    // === Magic hover disk under feet (only mid-air with hover engaged) ===
    if (hovering && !onGround) {
        const t = Date.now() / 100;
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = '#3da9ff';
        ctx.beginPath();
        ctx.ellipse(x + 15, y + 53, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#a0d8ff';
        ctx.beginPath();
        ctx.ellipse(x + 15, y + 53, 18 + Math.sin(t * 0.4) * 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(x + 15, y + 52, 6 + Math.cos(t * 0.5) * 2, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}


// ----------------------------------------------------------------------------
// Character drawing (programmatic, distinguishing each by silhouette)
// ----------------------------------------------------------------------------
export function drawCharacter(ctx, charDef, x, y, frame, opts = {}) {
    const { onGround = true, hovering = false, moving = false, invincible = false } = opts;
    const f = Math.floor(frame) % 4;
    const phase = (frame % 4) / 4;

    // Aura for Super Sonic / star invincibility
    if (charDef.glow || invincible) {
        ctx.save();
        const t = Date.now() / 100;
        const auraColor = invincible
            ? `hsl(${(t * 30) % 360}, 100%, 60%)`
            : '#ffeb3b';
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.ellipse(x + 15, y + 25, 28 + Math.sin(t * 0.5) * 4, 32 + Math.cos(t * 0.5) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Your Son: warrior render handled in its own helper
    if (charDef.id === 'yourSon') {
        drawYourSonWarrior(ctx, x, y, f, moving, onGround, hovering);
        return;
    }


    // Star Runner: comet streak behind
    if (charDef.id === 'starRunner') {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(x - 8, y + 20, 12, 4);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(x - 14, y + 24, 16, 3);
        ctx.restore();
    }
    // Tails: extra two tail ovals behind the body
    if (charDef.id === 'tails') {
        ctx.save();
        ctx.fillStyle = '#FFA500';
        const tailWag = Math.sin(frame * 1.5) * 3;
        ctx.beginPath();
        ctx.ellipse(x + 1, y + 28 + tailWag, 7, 4, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 1, y + 36 - tailWag, 7, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // tail tips
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(x - 4, y + 28 + tailWag, 3, 2.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x - 4, y + 36 - tailWag, 3, 2.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Shorts
    ctx.fillStyle = charDef.secondary;
    ctx.fillRect(x + 5, y + 25, 20, 15);

    // Shirt
    ctx.fillStyle = charDef.primary;
    ctx.fillRect(x + 5, y + 10, 20, 15);

    // Head
    ctx.fillStyle = '#FFE4B5';
    ctx.fillRect(x + 8, y, 14, 12);

    // Hair / signature top
    ctx.fillStyle = charDef.hair;
    if (charDef.id === 'knuckles') {
        // Knuckles dreadlocks
        ctx.fillRect(x + 6, y - 1, 18, 7);
        ctx.fillRect(x + 4, y + 6, 4, 8);
        ctx.fillRect(x + 22, y + 6, 4, 8);
    } else if (charDef.id === 'superSonic' || charDef.id === 'starRunner') {
        // Spiky hair
        ctx.fillRect(x + 6, y - 2, 18, 8);
        ctx.beginPath();
        ctx.moveTo(x + 6, y - 2); ctx.lineTo(x + 8, y - 6); ctx.lineTo(x + 12, y - 2);
        ctx.moveTo(x + 14, y - 2); ctx.lineTo(x + 17, y - 7); ctx.lineTo(x + 20, y - 2);
        ctx.fill();
    } else if (charDef.id === 'tails') {
        // Fox ears
        ctx.fillRect(x + 6, y - 1, 18, 6);
        ctx.beginPath();
        ctx.moveTo(x + 6, y - 1); ctx.lineTo(x + 4, y - 7); ctx.lineTo(x + 10, y - 1);
        ctx.moveTo(x + 20, y - 1); ctx.lineTo(x + 26, y - 7); ctx.lineTo(x + 24, y - 1);
        ctx.fill();
    } else {
        ctx.fillRect(x + 6, y - 2, 18, 8);
    }

    // Eyes (cartoony)
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 10, y + 3, 3, 4);
    ctx.fillRect(x + 17, y + 3, 3, 4);
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 11, y + 4, 1.5, 2.5);
    ctx.fillRect(x + 18, y + 4, 1.5, 2.5);

    // Arms with running animation
    ctx.fillStyle = '#FFE4B5';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 2, y + 10, 4, 14);
            ctx.fillRect(x + 24, y + 14, 4, 10);
        } else {
            ctx.fillRect(x + 2, y + 14, 4, 10);
            ctx.fillRect(x + 24, y + 10, 4, 14);
        }
    } else {
        ctx.fillRect(x + 2, y + 12, 4, 12);
        ctx.fillRect(x + 24, y + 12, 4, 12);
    }

    // Knuckles white gloves
    if (charDef.id === 'knuckles') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 1, y + 22, 6, 5);
        ctx.fillRect(x + 23, y + 22, 6, 5);
    }

    // Legs
    ctx.fillStyle = '#FFE4B5';
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 8, y + 38, 6, 10);
            ctx.fillRect(x + 16, y + 42, 6, 6);
        } else {
            ctx.fillRect(x + 8, y + 42, 6, 6);
            ctx.fillRect(x + 16, y + 38, 6, 10);
        }
    } else {
        ctx.fillRect(x + 8, y + 40, 6, 8);
        ctx.fillRect(x + 16, y + 40, 6, 8);
    }

    // Shoes
    ctx.fillStyle = charDef.shoes;
    if (moving && onGround) {
        if (f === 0 || f === 2) {
            ctx.fillRect(x + 6, y + 46, 8, 6);
            ctx.fillRect(x + 16, y + 50, 8, 2);
        } else {
            ctx.fillRect(x + 6, y + 50, 8, 2);
            ctx.fillRect(x + 16, y + 46, 8, 6);
        }
    } else {
        ctx.fillRect(x + 6, y + 48, 8, 4);
        ctx.fillRect(x + 16, y + 48, 8, 4);
    }
    // Shoe stripe
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 7, y + 49, 6, 1.5);
    ctx.fillRect(x + 17, y + 49, 6, 1.5);

    // Smart watch on the player only
    if (charDef.id === 'yourSon') {
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 1, y + 16, 6, 4);
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(x + 2, y + 17, 4, 2);
    }

    // Hoverboard (Your Son only, on ground or hovering)
    if (charDef.id === 'yourSon' && (onGround || hovering)) {
        const hy = y + 52;
        ctx.fillStyle = 'rgba(0, 191, 255, 0.4)';
        ctx.fillRect(x + 3, hy + 3, 26, 4);
        ctx.fillStyle = '#1E90FF';
        ctx.fillRect(x + 4, hy + 2, 24, 6);
        ctx.fillStyle = '#00BFFF';
        ctx.fillRect(x + 6, hy + 3, 20, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 15, hy + 1, 2, 8);
        ctx.fillStyle = '#4169E1';
        ctx.fillRect(x + 4, hy + 2, 24, 2);
        ctx.fillRect(x + 4, hy + 6, 24, 2);
    }
}

