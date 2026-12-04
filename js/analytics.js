/* Vercel Web Analytics initialization */

/**
 * Initialize Vercel Web Analytics
 * This script loads and injects the Vercel analytics tracking code.
 * Analytics will only be active when deployed on Vercel.
 */
(function() {
  // Queue for analytics events before the script loads
  window.va = window.va || function () { 
    (window.vaq = window.vaq || []).push(arguments); 
  };

  // Load the Vercel analytics script
  // The path /_vercel/insights/script.js is automatically provided by Vercel during deployment
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  
  // Append to head to start tracking
  const firstScript = document.getElementsByTagName('script')[0];
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
})();
