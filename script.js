// DOM Elements
const prayerInput = document.getElementById('prayer-text');
const sendButton = document.getElementById('send-button');
const envelope = document.getElementById('envelope');
const envelopeFlap = document.getElementById('envelope-flap');
const letter = document.getElementById('letter');
const successMessage = document.getElementById('success-message');
const shareLink = document.getElementById('share-link');
const copyButton = document.getElementById('copy-button');
const newPrayerButton = document.getElementById('new-prayer-button');
const charCount = document.getElementById('char-count');

// State management
let isAnimating = false;
let currentPrayerId = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initializeApp);

function initializeApp() {
    
    // Character counter
    prayerInput.addEventListener('input', updateCharacterCount);
    
    // Send button click handler
    sendButton.addEventListener('click', handleSendPrayer);
    
    // Copy button handler
    copyButton.addEventListener('click', handleCopyLink);
    
    // New prayer button handler
    newPrayerButton.addEventListener('click', handleNewPrayer);
    
    // Close success message when clicking outside
    successMessage.addEventListener('click', function(e) {
        if (e.target === successMessage) {
            closeSuccessMessage();
        }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && successMessage.classList.contains('show')) {
            closeSuccessMessage();
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isAnimating) {
            handleSendPrayer();
        }
    });
    
    // Check for shared prayer in URL
    checkForSharedPrayer();
    
    // Initial character count
    updateCharacterCount();
}

function updateCharacterCount() {
    const count = prayerInput.value.length;
    charCount.textContent = count;
    
    // Update button state
    sendButton.disabled = count === 0 || isAnimating;
    
    // Color coding for character count
    if (count > 450) {
        charCount.style.color = '#e53e3e';
    } else if (count > 400) {
        charCount.style.color = '#dd6b20';
    } else {
        charCount.style.color = '#718096';
    }
}

async function handleSendPrayer() {
    if (isAnimating || prayerInput.value.trim() === '') return;
    
    const prayerText = prayerInput.value.trim();
    
    try {
        isAnimating = true;
        sendButton.disabled = true;
        sendButton.innerHTML = '<span class="button-text">Sending...</span><div class="button-glow"></div>';
        
        // Add prayer text to letter
        const letterContent = letter.querySelector('.letter-content');
        letterContent.textContent = prayerText.length > 100 ? 
            prayerText.substring(0, 100) + '...' : prayerText;
        
        // Start envelope animation
        await animateEnvelopeOpening();
        
        // Generate prayer ID and shareable link
        currentPrayerId = generatePrayerId();
        const prayerData = {
            id: currentPrayerId,
            text: prayerText,
            timestamp: new Date().toISOString(),
            sender: 'Anonymous'
        };
        
        // Store prayer in localStorage
        storePrayer(prayerData);
        
        // Generate shareable link
        const shareableLink = generateShareableLink(currentPrayerId);
        shareLink.value = shareableLink;
        
        // Show success message after animation
        setTimeout(() => {
            showSuccessMessage();
            isAnimating = false;
        }, 1000);
        
    } catch (error) {
        console.error('Error sending prayer:', error);
        resetSendButton();
        isAnimating = false;
        showErrorMessage('Something went wrong. Please try again.');
    }
}

async function animateEnvelopeOpening() {
    return new Promise((resolve) => {
        // Step 1: Show letter inside envelope
        letter.classList.add('visible');
        
        // Step 2: Open envelope flap
        setTimeout(() => {
            envelopeFlap.classList.add('open');
        }, 300);
        
        // Step 3: Letter flies up (already handled by CSS)
        setTimeout(() => {
            resolve();
        }, 1200);
    });
}

function generatePrayerId() {
    return 'prayer_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function storePrayer(prayerData) {
    try {
        const prayers = JSON.parse(localStorage.getItem('prayers') || '{}');
        prayers[prayerData.id] = prayerData;
        localStorage.setItem('prayers', JSON.stringify(prayers));
    } catch (error) {
        console.error('Error storing prayer:', error);
    }
}

function generateShareableLink(prayerId) {
    const prayers = JSON.parse(localStorage.getItem('prayers') || '{}');
    const prayer = prayers[prayerId];
    
    if (prayer) {
        // Encode prayer content in URL for cross-device sharing
        const encodedPrayer = btoa(encodeURIComponent(JSON.stringify({
            text: prayer.text,
            timestamp: prayer.timestamp
        })));
        const baseUrl = window.location.origin + window.location.pathname;
        return `${baseUrl}?shared=${encodedPrayer}`;
    }
    
    // Fallback to old method
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?prayer=${prayerId}`;
}

function showSuccessMessage() {
    successMessage.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Add celebration effect
    createCelebrationEffect();
}

function closeSuccessMessage() {
    successMessage.classList.remove('show');
    document.body.style.overflow = 'auto';
}

function handleCopyLink() {
    navigator.clipboard.writeText(shareLink.value).then(() => {
        copyButton.textContent = 'Copied!';
        copyButton.classList.add('copied');
        
        setTimeout(() => {
            copyButton.textContent = 'Copy Link';
            copyButton.classList.remove('copied');
        }, 2000);
    }).catch(() => {
        // Fallback for older browsers
        shareLink.select();
        document.execCommand('copy');
        copyButton.textContent = 'Copied!';
        copyButton.classList.add('copied');
        
        setTimeout(() => {
            copyButton.textContent = 'Copy Link';
            copyButton.classList.remove('copied');
        }, 2000);
    });
}

function handleNewPrayer() {
    closeSuccessMessage();
    resetForm();
}

function resetForm() {
    prayerInput.value = '';
    updateCharacterCount();
    resetSendButton();
    resetEnvelope();
}

function resetSendButton() {
    sendButton.disabled = false;
    sendButton.innerHTML = '<span class="button-text">Send to God</span><div class="button-glow"></div>';
}

function resetEnvelope() {
    envelopeFlap.classList.remove('open');
    letter.classList.remove('visible');
    const letterContent = letter.querySelector('.letter-content');
    letterContent.textContent = '';
}

function checkForSharedPrayer() {
    const urlParams = new URLSearchParams(window.location.search);
    
    // Check for new URL-based sharing first
    const sharedData = urlParams.get('shared');
    if (sharedData) {
        try {
            const decodedPrayer = JSON.parse(decodeURIComponent(atob(sharedData)));
            displaySharedPrayer(null, decodedPrayer);
            return;
        } catch (error) {
            console.error('Error decoding shared prayer:', error);
        }
    }
    
    // Fallback to old localStorage-based sharing
    const prayerId = urlParams.get('prayer');
    if (prayerId) {
        displaySharedPrayer(prayerId);
    }
}

function displaySharedPrayer(prayerId, prayerData = null) {
    try {
        let prayer;
        
        if (prayerData) {
            // Use directly provided prayer data (from URL)
            prayer = prayerData;
        } else if (prayerId) {
            // Try to get from localStorage (fallback)
            const prayers = JSON.parse(localStorage.getItem('prayers') || '{}');
            prayer = prayers[prayerId];
        }
        
        if (prayer) {
            // Show the shared prayer in a special view
            showSharedPrayerView(prayer);
        } else {
            showSharedPrayerNotFound();
        }
    } catch (error) {
        console.error('Error loading shared prayer:', error);
        showSharedPrayerNotFound();
    }
}

function showSharedPrayerView(prayer) {
    const sharedView = document.createElement('div');
    sharedView.className = 'shared-prayer-view';
    sharedView.innerHTML = `
        <div class="shared-prayer-content">
            <h2>A Prayer Shared with Love</h2>
            <p class="envelope-instruction">Click the envelope to open and read the prayer</p>
            
            <!-- Shared Envelope -->
            <div class="shared-envelope-container">
                <div class="shared-envelope" id="shared-envelope">
                    <div class="shared-envelope-back"></div>
                    <div class="shared-envelope-front"></div>
                    <div class="shared-envelope-flap" id="shared-envelope-flap"></div>
                    <div class="shared-letter" id="shared-letter">
                        <div class="shared-letter-content">${prayer.text}</div>
                    </div>
                </div>
            </div>
            
            <!-- Prayer content (initially hidden) -->
            <div class="shared-prayer-text" id="shared-prayer-text" style="display: none;">
                ${prayer.text}
            </div>
            <div class="shared-prayer-meta" id="shared-prayer-meta" style="display: none;">
                <p>Sent on ${new Date(prayer.timestamp).toLocaleDateString()}</p>
                <p>May this prayer bring peace and comfort to all who read it 🙏</p>
            </div>
            <button class="close-shared-view" onclick="closeSharedView()">Send Your Own Prayer</button>
        </div>
    `;
    
    document.body.appendChild(sharedView);
    
    // Add click handler for envelope opening
    const sharedEnvelope = document.getElementById('shared-envelope');
    sharedEnvelope.addEventListener('click', openSharedEnvelope);
    
    // Add styles for shared view
    const style = document.createElement('style');
    style.textContent = `
        .shared-prayer-view {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
            background-size: 400% 400%;
            animation: sharedGradientShift 8s ease-in-out infinite;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2000;
            overflow: hidden;
        }
        
        .shared-prayer-view::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
                        radial-gradient(circle at 70% 80%, rgba(255, 255, 255, 0.08) 0%, transparent 50%);
            animation: sharedShimmer 6s ease-in-out infinite;
            pointer-events: none;
        }
        
        .shared-prayer-view::after {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: 
                radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.05) 0%, transparent 30%),
                radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.03) 0%, transparent 40%),
                radial-gradient(circle at 40% 80%, rgba(255, 255, 255, 0.04) 0%, transparent 35%);
            animation: sharedFloatingLights 10s ease-in-out infinite;
            pointer-events: none;
        }
        
        .shared-prayer-content {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(20px);
            padding: 3rem;
            border-radius: 25px;
            max-width: 650px;
            margin: 2rem;
            text-align: center;
            box-shadow: 
                0 25px 80px rgba(0, 0, 0, 0.15),
                0 0 0 1px rgba(255, 255, 255, 0.3),
                inset 0 1px 0 rgba(255, 255, 255, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.2);
            position: relative;
            animation: sharedContentFloat 6s ease-in-out infinite;
        }
        
        .shared-prayer-content::before {
            content: '';
            position: absolute;
            top: -2px;
            left: -2px;
            right: -2px;
            bottom: -2px;
            background: linear-gradient(45deg, #a78bfa, #ec4899, #f59e0b, #10b981);
            border-radius: 27px;
            z-index: -1;
            opacity: 0.3;
            animation: sharedBorderGlow 4s ease-in-out infinite;
        }
        
        .shared-prayer-content h2 {
            color: #2d3748;
            font-family: 'Playfair Display', serif;
            font-size: 2.2rem;
            margin-bottom: 1.2rem;
            font-weight: 700;
            letter-spacing: 0.5px;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            animation: sharedTitleGlow 3s ease-in-out infinite;
        }
        
        .envelope-instruction {
            color: #4a5568;
            font-family: 'Crimson Text', serif;
            font-size: 1.1rem;
            margin-bottom: 2.5rem;
            font-style: italic;
            opacity: 0.8;
            letter-spacing: 0.3px;
            line-height: 1.6;
        }
        
        /* Enhanced Shared Envelope Styles */
        .shared-envelope-container {
            display: flex;
            justify-content: center;
            margin: 2.5rem 0;
            perspective: 1200px;
            filter: drop-shadow(0 10px 30px rgba(0, 0, 0, 0.2));
        }
        
        .shared-envelope {
            position: relative;
            width: 220px;
            height: 160px;
            cursor: pointer;
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            transform-style: preserve-3d;
        }
        
        .shared-envelope:hover {
            transform: scale(1.08) rotateY(5deg);
            filter: brightness(1.1);
        }
        
        .shared-envelope-back {
            position: absolute;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e0 50%, #a0aec0 100%);
            border-radius: 12px;
            border: 2px solid #718096;
            box-shadow: 
                0 8px 25px rgba(0, 0, 0, 0.15),
                inset 0 1px 0 rgba(255, 255, 255, 0.5);
        }
        
        .shared-envelope-front {
            position: absolute;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 50%, #e2e8f0 100%);
            border-radius: 12px;
            border: 2px solid #718096;
            clip-path: polygon(0 0, 50% 65%, 100% 0, 100% 100%, 0 100%);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
        }
        
        .shared-envelope-flap {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 80px;
            background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e0 50%, #a0aec0 100%);
            border: 2px solid #718096;
            border-radius: 12px 12px 0 0;
            clip-path: polygon(0 0, 50% 100%, 100% 0);
            transform-origin: 50% 0%;
            transition: all 1s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 3;
            box-shadow: 
                0 4px 15px rgba(0, 0, 0, 0.1),
                inset 0 1px 0 rgba(255, 255, 255, 0.4);
        }
        
        .shared-envelope-flap.open {
            transform: rotateX(-180deg);
            box-shadow: 0 -4px 15px rgba(0, 0, 0, 0.2);
        }
        
        .shared-letter {
            position: absolute;
            top: 25px;
            left: 18px;
            width: calc(100% - 36px);
            height: calc(100% - 50px);
            background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
            border-radius: 8px;
            border: 1px solid #e2e8f0;
            opacity: 0;
            transform: translateY(20px) scale(0.9);
            transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 2;
            box-shadow: 
                0 4px 12px rgba(0, 0, 0, 0.1),
                inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }
        
        .shared-letter.visible {
            opacity: 1;
            transform: translateY(0) scale(1);
        }
        
        .shared-letter-content {
            padding: 1rem;
            font-family: 'Crimson Text', serif;
            font-size: 0.85rem;
            color: #4a5568;
            line-height: 1.4;
            text-align: left;
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 4;
            -webkit-box-orient: vertical;
        }
        
        /* Shared Prayer Text and Meta Styles */
        .shared-prayer-text {
            font-family: 'Crimson Text', serif;
            font-size: 1.3rem;
            line-height: 1.8;
            color: #2d3748;
            margin: 2rem 0;
            padding: 2rem;
            background: rgba(255, 255, 255, 0.8);
            border-radius: 15px;
            border: 1px solid rgba(226, 232, 240, 0.6);
            box-shadow: 
                0 8px 25px rgba(0, 0, 0, 0.08),
                inset 0 1px 0 rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(10px);
            animation: sharedTextGlow 4s ease-in-out infinite;
            opacity: 0;
            transform: translateY(20px);
            transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .shared-prayer-meta {
            margin-top: 2rem;
            padding: 1.5rem;
            background: rgba(255, 255, 255, 0.7);
            border-radius: 12px;
            border: 1px solid rgba(226, 232, 240, 0.5);
            backdrop-filter: blur(8px);
            opacity: 0;
            transform: translateY(20px);
            transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .shared-prayer-meta p {
            margin: 0.5rem 0;
            font-family: 'Crimson Text', serif;
            color: #4a5568;
            font-size: 1rem;
            line-height: 1.6;
        }
        
        .shared-prayer-meta p:first-child {
            font-weight: 500;
            color: #2d3748;
        }
        
        .shared-prayer-meta p:last-child {
            font-style: italic;
            color: #6b46c1;
            font-weight: 500;
        }
        
        .close-shared-view {
            background: linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%);
            color: white;
            border: none;
            padding: 1rem 2.5rem;
            border-radius: 50px;
            font-family: 'Inter', sans-serif;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            margin-top: 2rem;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            box-shadow: 
                0 8px 25px rgba(167, 139, 250, 0.3),
                0 0 0 1px rgba(255, 255, 255, 0.1);
            position: relative;
            overflow: hidden;
        }
        
        .close-shared-view::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
            transition: left 0.5s ease;
        }
        
        .close-shared-view:hover {
            transform: translateY(-2px);
            box-shadow: 
                0 12px 35px rgba(167, 139, 250, 0.4),
                0 0 0 1px rgba(255, 255, 255, 0.2);
        }
        
        .close-shared-view:hover::before {
            left: 100%;
        }
        
        .close-shared-view:active {
            transform: translateY(0);
        }
            /* Shared View Animations */
        @keyframes sharedGradientShift {
            0%, 100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
        }
        
        @keyframes sharedShimmer {
            0%, 100% { opacity: 0.3; transform: translateX(-20px); }
            50% { opacity: 0.6; transform: translateX(20px); }
        }
        
        @keyframes sharedFloatingLights {
            0%, 100% { opacity: 0.2; transform: translate(0, 0) scale(1); }
            33% { opacity: 0.4; transform: translate(10px, -15px) scale(1.1); }
            66% { opacity: 0.3; transform: translate(-15px, 10px) scale(0.9); }
        }
        
        @keyframes sharedContentFloat {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-8px); }
        }
        
        @keyframes sharedBorderGlow {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 0.6; }
        }
        
        @keyframes sharedTitleGlow {
            0%, 100% { text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); }
            50% { text-shadow: 0 2px 8px rgba(167, 139, 250, 0.3), 0 0 20px rgba(167, 139, 250, 0.1); }
        }
        
        @keyframes sharedTextGlow {
            0%, 100% { box-shadow: 0 8px 25px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8); }
            50% { box-shadow: 0 12px 35px rgba(167, 139, 250, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.9); }
        }
    `;
    document.head.appendChild(style);
}

function openSharedEnvelope() {
    const sharedEnvelopeFlap = document.getElementById('shared-envelope-flap');
    const sharedLetter = document.getElementById('shared-letter');
    const sharedPrayerText = document.getElementById('shared-prayer-text');
    const sharedPrayerMeta = document.getElementById('shared-prayer-meta');
    const sharedEnvelope = document.getElementById('shared-envelope');
    const instruction = document.querySelector('.envelope-instruction');
    
    // Hide instruction
    if (instruction) {
        instruction.style.display = 'none';
    }
    
    // Disable further clicks
    sharedEnvelope.style.pointerEvents = 'none';
    
    // Add magical sparkle effect
    createSharedSparkleEffect(sharedEnvelope);
    
    // Step 1: Show letter inside envelope with gentle animation
    setTimeout(() => {
        sharedLetter.classList.add('visible');
        // Add gentle glow to envelope
        sharedEnvelope.style.filter = 'drop-shadow(0 0 20px rgba(167, 139, 250, 0.4))';
    }, 300);
    
    // Step 2: Open envelope flap with enhanced animation
    setTimeout(() => {
        sharedEnvelopeFlap.classList.add('open');
        // Add opening sound effect (visual feedback)
        createOpeningRipple(sharedEnvelope);
    }, 800);
    
    // Step 3: Letter floats up and transforms
    setTimeout(() => {
        sharedLetter.style.transform = 'translateY(-30px) scale(1.1)';
        sharedLetter.style.transition = 'all 1.2s cubic-bezier(0.4, 0, 0.2, 1)';
        sharedLetter.style.filter = 'drop-shadow(0 8px 25px rgba(167, 139, 250, 0.3))';
    }, 1200);
    
    // Step 4: Show prayer content with beautiful fade-in
    setTimeout(() => {
        sharedPrayerText.style.display = 'block';
        sharedPrayerMeta.style.display = 'block';
        
        // Animate prayer text appearance
        setTimeout(() => {
            sharedPrayerText.style.opacity = '1';
            sharedPrayerText.style.transform = 'translateY(0)';
            sharedPrayerMeta.style.opacity = '1';
            sharedPrayerMeta.style.transform = 'translateY(0)';
        }, 100);
        
        // Hide envelope with elegant fade
        const envelopeContainer = document.querySelector('.shared-envelope-container');
        if (envelopeContainer) {
            envelopeContainer.style.opacity = '0';
            envelopeContainer.style.transform = 'scale(0.8) translateY(-20px)';
            envelopeContainer.style.transition = 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
            
            // Remove envelope after animation
            setTimeout(() => {
                envelopeContainer.style.display = 'none';
            }, 800);
        }
        
        // Add celebration particles
        createSharedCelebrationEffect();
    }, 1800);
}

function createSharedSparkleEffect(element) {
    const rect = element.getBoundingClientRect();
    const container = element.closest('.shared-prayer-content');
    
    for (let i = 0; i < 8; i++) {
        const sparkle = document.createElement('div');
        sparkle.style.cssText = `
            position: absolute;
            width: 4px;
            height: 4px;
            background: radial-gradient(circle, #a78bfa, #ec4899);
            border-radius: 50%;
            pointer-events: none;
            z-index: 1000;
            left: ${rect.left - container.getBoundingClientRect().left + Math.random() * rect.width}px;
            top: ${rect.top - container.getBoundingClientRect().top + Math.random() * rect.height}px;
            animation: sparkleFloat 2s ease-out forwards;
        `;
        
        container.appendChild(sparkle);
        
        setTimeout(() => sparkle.remove(), 2000);
    }
    
    // Add sparkle animation
    if (!document.querySelector('#sparkle-animation')) {
        const sparkleStyle = document.createElement('style');
        sparkleStyle.id = 'sparkle-animation';
        sparkleStyle.textContent = `
            @keyframes sparkleFloat {
                0% { opacity: 1; transform: scale(0) rotate(0deg); }
                50% { opacity: 1; transform: scale(1) rotate(180deg); }
                100% { opacity: 0; transform: scale(0) rotate(360deg) translateY(-30px); }
            }
        `;
        document.head.appendChild(sparkleStyle);
    }
}

function createOpeningRipple(element) {
    const ripple = document.createElement('div');
    const rect = element.getBoundingClientRect();
    const container = element.closest('.shared-prayer-content');
    
    ripple.style.cssText = `
        position: absolute;
        left: ${rect.left - container.getBoundingClientRect().left + rect.width/2}px;
        top: ${rect.top - container.getBoundingClientRect().top + rect.height/2}px;
        width: 0;
        height: 0;
        border: 2px solid rgba(167, 139, 250, 0.6);
        border-radius: 50%;
        pointer-events: none;
        z-index: 999;
        animation: rippleExpand 1s ease-out forwards;
    `;
    
    container.appendChild(ripple);
    setTimeout(() => ripple.remove(), 1000);
    
    // Add ripple animation
    if (!document.querySelector('#ripple-animation')) {
        const rippleStyle = document.createElement('style');
        rippleStyle.id = 'ripple-animation';
        rippleStyle.textContent = `
            @keyframes rippleExpand {
                0% { width: 0; height: 0; opacity: 1; }
                100% { width: 200px; height: 200px; margin: -100px 0 0 -100px; opacity: 0; }
            }
        `;
        document.head.appendChild(rippleStyle);
    }
}

function createSharedCelebrationEffect() {
    const container = document.querySelector('.shared-prayer-content');
    const symbols = ['✨', '🙏', '💫', '🌟', '💝', '🕊️'];
    
    for (let i = 0; i < 12; i++) {
        setTimeout(() => {
            const particle = document.createElement('div');
            particle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
            particle.style.cssText = `
                position: absolute;
                font-size: 1.2rem;
                pointer-events: none;
                z-index: 1001;
                left: ${Math.random() * 100}%;
                top: 100%;
                animation: celebrationFloat 3s ease-out forwards;
            `;
            
            container.appendChild(particle);
            setTimeout(() => particle.remove(), 3000);
        }, i * 150);
    }
    
    // Add celebration animation
    if (!document.querySelector('#celebration-animation')) {
        const celebrationStyle = document.createElement('style');
        celebrationStyle.id = 'celebration-animation';
        celebrationStyle.textContent = `
            @keyframes celebrationFloat {
                0% { 
                    opacity: 1; 
                    transform: translateY(0) rotate(0deg) scale(0.5); 
                }
                50% { 
                    opacity: 1; 
                    transform: translateY(-100px) rotate(180deg) scale(1); 
                }
                100% { 
                    opacity: 0; 
                    transform: translateY(-200px) rotate(360deg) scale(0.3); 
                }
            }
        `;
        document.head.appendChild(celebrationStyle);
    }
}

function showSharedPrayerNotFound() {
    const notification = document.createElement('div');
    notification.className = 'prayer-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <p>This prayer link is no longer available, but your intention to connect is beautiful. 🙏</p>
            <button onclick="this.parentElement.parentElement.remove()">Continue</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Add styles for notification
    const style = document.createElement('style');
    style.textContent = `
        .prayer-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #ffffff 0%, #f7fafc 100%);
            padding: 1.5rem;
            border-radius: 12px;
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
            border: 1px solid rgba(226, 232, 240, 0.8);
            z-index: 1000;
            max-width: 300px;
            animation: slideIn 0.3s ease;
        }
        
        .notification-content p {
            margin-bottom: 1rem;
            color: #4a5568;
            font-size: 0.9rem;
        }
        
        .notification-content button {
            background: #a78bfa;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.9rem;
        }
        
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function closeSharedView() {
    const sharedView = document.querySelector('.shared-prayer-view');
    if (sharedView) {
        sharedView.remove();
    }
    
    // Clean up URL
    const url = new URL(window.location);
    url.searchParams.delete('prayer');
    window.history.replaceState({}, document.title, url);
}

function createCelebrationEffect() {
    // Create floating hearts/sparkles effect
    for (let i = 0; i < 12; i++) {
        setTimeout(() => {
            createFloatingElement();
        }, i * 100);
    }
}

function createFloatingElement() {
    const element = document.createElement('div');
    element.className = 'floating-element';
    element.innerHTML = Math.random() > 0.5 ? '✨' : '🙏';
    
    // Random position
    element.style.left = Math.random() * 100 + '%';
    element.style.animationDelay = Math.random() * 2 + 's';
    
    document.body.appendChild(element);
    
    // Add styles for floating elements
    if (!document.querySelector('#floating-styles')) {
        const style = document.createElement('style');
        style.id = 'floating-styles';
        style.textContent = `
            .floating-element {
                position: fixed;
                top: 100%;
                font-size: 1.5rem;
                pointer-events: none;
                z-index: 999;
                animation: floatUp 3s ease-out forwards;
            }
            
            @keyframes floatUp {
                0% {
                    transform: translateY(0) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translateY(-100vh) rotate(360deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Remove element after animation
    setTimeout(() => {
        if (element.parentElement) {
            element.remove();
        }
    }, 3000);
}

function showErrorMessage(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #fed7d7;
        color: #c53030;
        padding: 1rem;
        border-radius: 8px;
        border: 1px solid #feb2b2;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        if (errorDiv.parentElement) {
            errorDiv.remove();
        }
    }, 3000);
}

// Make closeSharedView globally available
window.closeSharedView = closeSharedView;