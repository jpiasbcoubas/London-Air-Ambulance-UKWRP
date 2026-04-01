const DISCORD_WEBHOOK_URL = "YOUR_DISCORD_WEBHOOK_URL_HERE";

function sendWebhook(title, description, color = 14423100) {
    if (DISCORD_WEBHOOK_URL === "YOUR_DISCORD_WEBHOOK_URL_HERE") {
        alert("System Error: Discord Webhook URL is not configured in the script.");
        return;
    }

    const payload = {
        username: "LAA Portal System",
        avatar_url: "https://upload.wikimedia.org/wikipedia/en/thumb/8/8e/London%27s_Air_Ambulance_logo.svg/1200px-London%27s_Air_Ambulance_logo.svg.png",
        embeds: [{
            title: title,
            description: description,
            color: color,
            footer: {
                text: "London Air Ambulance • Operations Portal"
            },
            timestamp: new Date().toISOString()
        }]
    };

    fetch(DISCORD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    }).then(response => {
        if (response.ok) {
            alert("Report successfully transmitted to communications.");
        } else {
            alert("Failed to transmit report. Please contact IT.");
        }
    }).catch(error => {
        console.error("Webhook Error:", error);
    });
}

function submitBagLog() {
    const title = document.getElementById('bag-title').value;
    const details = document.getElementById('bag-details').value;
    
    if (!title || !details) {
        alert("Validation Error: Please fill in all report fields.");
        return;
    }

    const description = `**Reporting Officer:** ${currentUser || 'Unknown'}\n\n**Incident Details:**\n${details}`;
    
    sendWebhook(`🚨 NEW INCIDENT REPORT: ${title}`, description);
    
    document.getElementById('bag-title').value = '';
    document.getElementById('bag-details').value = '';
}