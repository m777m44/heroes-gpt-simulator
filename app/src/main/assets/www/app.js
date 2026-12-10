document.addEventListener('DOMContentLoaded', () => {
    const contentDiv = document.getElementById('app-content');
    
    // زر تفاعل بسيط للتأكد من عمل JS
    const button = document.createElement('button');
    button.textContent = 'Run Simulation';
    
    button.addEventListener('click', () => {
        contentDiv.innerHTML = '<p style="color: green;">Simulation started successfully!</p>';
        contentDiv.innerHTML += '<p>Time: ' + new Date().toLocaleTimeString() + '</p>';
    });

    contentDiv.appendChild(button);
});