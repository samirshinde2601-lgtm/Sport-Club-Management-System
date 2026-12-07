
document.getElementById("registrationForm")
.addEventListener("submit", function(event) {
    event.preventDefault();

    alert("Registration submitted successfully!");

    this.reset();
});
