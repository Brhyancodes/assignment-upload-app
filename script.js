let selectedFile = null;
let currentSlide = 0;
const totalSlides = 3;

const elements = {
    studentName: document.getElementById('studentName'),
    assignmentId: document.getElementById('assignmentId'),
    admissionNumber: document.getElementById('admissionNumber'),
    imageInput: document.getElementById('imageInput'),
    fileButton: document.getElementById('fileButton'),
    fileButtonText: document.getElementById('fileButtonText'),
    previewContainer: document.getElementById('previewContainer'),
    imagePreview: document.getElementById('imagePreview'),
    removeImage: document.getElementById('removeImage'),
    submitBtn: document.getElementById('submitBtn'),
    message: document.getElementById('message')
};

// Slider functionality
function showSlide(index) {
    const slides = document.querySelectorAll('.slide');
    const dots = document.querySelectorAll('.dot');

    slides.forEach((slide, i) => {
        slide.classList.remove('active', 'exit-left');
        if (i === index) {
            slide.classList.add('active');
        } else if (i < index) {
            slide.classList.add('exit-left');
        }
    });

    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
    });

    currentSlide = index;
}

// Auto-advance slider
setInterval(() => {
    currentSlide = (currentSlide + 1) % totalSlides;
    showSlide(currentSlide);
}, 5000);

// Manual slide navigation
document.querySelectorAll('.dot').forEach(dot => {
    dot.addEventListener('click', (e) => {
        const slideIndex = parseInt(e.target.dataset.slide);
        showSlide(slideIndex);
    });
});

// Handle file input
elements.imageInput.addEventListener('change', function(e) {
    console.log('File input changed', e.target.files);
    const file = e.target.files[0];
    if (file) {
        console.log('File selected:', file.name, file.type, file.size);
        selectedFile = file;
        elements.fileButtonText.textContent = 'Change Image';
        
        const reader = new FileReader();
        reader.onload = function(e) {
            console.log('Image loaded for preview');
            elements.imagePreview.src = e.target.result;
            elements.previewContainer.style.display = 'block';
        };
        reader.onerror = function(e) {
            console.error('Error reading file:', e);
            showMessage('Error reading file', 'error');
        };
        reader.readAsDataURL(file);
    } else {
        console.log('No file selected');
    }
});

// Remove image
elements.removeImage.addEventListener('click', function() {
    selectedFile = null;
    elements.imageInput.value = '';
    elements.fileButtonText.textContent = 'Capture or Choose Image';
    elements.previewContainer.style.display = 'none';
    elements.imagePreview.src = '';
});

// Handle form submission
elements.submitBtn.addEventListener('click', async function() {
    // Validate inputs
    if (!elements.studentName.value.trim()) {
        showMessage('Please enter your name', 'error');
        return;
    }
    if (!elements.assignmentId.value) {
        showMessage('Please select assignment date', 'error');
        return;
    }
    if (!elements.admissionNumber.value.trim()) {
        showMessage('Please enter your admission number', 'error');
        return;
    }
    if (!selectedFile) {
        showMessage('Please select an image', 'error');
        return;
    }

    // Prepare form data
    const formData = new FormData();
    formData.append('studentName', elements.studentName.value.trim());
    formData.append('assignmentId', elements.assignmentId.value);
    formData.append('admissionNumber', elements.admissionNumber.value.trim());
    formData.append('image', selectedFile);

    // Disable button and show loading
    elements.submitBtn.disabled = true;
    elements.submitBtn.innerHTML = '<div class="spinner"></div> Uploading...';
    hideMessage();

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok && data.success) {
            showMessage('✅ Assignment uploaded successfully!<div class="message-url">URL: ' + data.url + '</div>', 'success');
            
            // Reset form
            elements.studentName.value = '';
            elements.assignmentId.value = '';
            elements.admissionNumber.value = '';
            selectedFile = null;
            elements.imageInput.value = '';
            elements.fileButtonText.textContent = 'Capture or Choose Image';
            elements.previewContainer.style.display = 'none';
            elements.imagePreview.src = '';
        } else {
            showMessage('❌ Upload failed: ' + (data.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        showMessage('❌ Upload failed: ' + error.message, 'error');
    } finally {
        elements.submitBtn.disabled = false;
        elements.submitBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg> Upload Assignment';
    }
});

function showMessage(text, type) {
    elements.message.innerHTML = text;
    elements.message.className = 'message show ' + type;
}

function hideMessage() {
    elements.message.className = 'message';
}
