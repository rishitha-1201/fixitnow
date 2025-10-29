// Debug: Show current user info from localStorage
window.addEventListener('DOMContentLoaded', function() {
    var debugDiv = document.getElementById('debugUserInfo');
    if (debugDiv) {
        var user = localStorage.getItem('user');
        var token = localStorage.getItem('token');
        debugDiv.innerHTML = '<strong>Current user:</strong> ' + (user ? user : '<em>none</em>') + '<br><strong>Token:</strong> ' + (token ? token : '<em>none</em>');
    }
});
