const { createCanvas } = require('canvas');
const GIFEncoder = require('gif-encoder-2');

const COLORS = [
    '#3369e8', '#d50f25', '#eeb211', '#009925'
];

function sanitizeName(name) {
    // Keep only letters, numbers, and basic symbols
    let sanitized = name.replace(/[^a-zA-Z0-9 !?#@]/g, "").trim();
    // If name is too short or empty after sanitization, use a solid fallback
    if (sanitized.length < 2) return "MEMBER";
    return sanitized; 
}

function drawWheel(ctx, members, angleOffset, size) {
    const center = size / 2;
    const radius = center - 20;
    const sliceAngle = (2 * Math.PI) / members.length;

    // Full white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    // Ultra high intensity blur (85% style) for the whole image
    ctx.filter = 'blur(4.5px)';

    // Subtle grey shadow behind the wheel
    ctx.save();
    ctx.shadowColor = 'rgba(128, 128, 128, 0.4)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    let activeColor = COLORS[0];

    members.forEach((member, i) => {
        const startAngle = i * sliceAngle + angleOffset;
        const endAngle = startAngle + sliceAngle;

        let checkAngle = (-angleOffset) % (2 * Math.PI);
        if (checkAngle < 0) checkAngle += 2 * Math.PI;
        if (checkAngle >= i * sliceAngle && checkAngle < (i + 1) * sliceAngle) {
            activeColor = COLORS[i % COLORS.length];
        }

        // Draw Slice
        ctx.beginPath();
        ctx.moveTo(center, center);
        ctx.arc(center, center, radius, startAngle, endAngle);
        ctx.fillStyle = COLORS[i % COLORS.length];
        ctx.fill();

        // Labels
        ctx.save();
        ctx.translate(center, center);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial'; 
        
        const rawName = member.displayName || (member.user && (member.user.globalName || member.user.username)) || 'Member';
        const finalName = sanitizeName(rawName).toUpperCase();
        const displayName = finalName.length > 20 ? finalName.substring(0, 18) + '...' : finalName;
        
        ctx.fillText(displayName, radius - 15, 4);
        ctx.restore();
    });

    // Reset filter for HUD elements to maintain basic recognition
    ctx.filter = 'none';

    // Center Hub
    ctx.beginPath();
    ctx.arc(center, center, 40, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // The Slender Notch Arrowhead
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(size - 35, center); 
    ctx.lineTo(size - 5, center - 18); 
    ctx.lineTo(size - 10, center); 
    ctx.lineTo(size - 5, center + 18); 
    ctx.closePath();
    ctx.fillStyle = activeColor;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Watermark
    ctx.fillStyle = '#000000';
    ctx.font = '14px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('wheelofnames.com', size - 15, size - 15);
}

async function generateWheelGif(members, winner, size = 450) { 
    const encoder = new GIFEncoder(size, size);
    encoder.start();
    encoder.setRepeat(0);   
    encoder.setDelay(60);   
    encoder.setQuality(30); 

    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    const winnerIndex = members.findIndex(m => m.id === winner.id);
    const sliceAngle = (2 * Math.PI) / members.length;
    const targetAngle = -(winnerIndex * sliceAngle + sliceAngle / 2);

    let currentAngle = 0;
    const totalFrames = 50; 
    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const fullSpins = 4 * 2 * Math.PI; 
    const totalRotation = fullSpins + (targetAngle - (currentAngle % (2 * Math.PI)));

    for (let i = 0; i < totalFrames; i++) {
        const progress = i / (totalFrames - 1);
        const currentRotation = totalRotation * easeOutQuart(progress);
        
        drawWheel(ctx, members, currentRotation, size);
        encoder.addFrame(ctx);
    }

    for (let i = 0; i < 15; i++) {
        drawWheel(ctx, members, totalRotation, size);
        encoder.addFrame(ctx);
    }

    encoder.finish();
    return encoder.out.getData();
}

module.exports = { generateWheelGif };
