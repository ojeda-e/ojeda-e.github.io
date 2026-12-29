const LIVE_HOST = "ojeda-e.com";
const MEASUREMENT_ID = "G-273158931";

function startGoogleAnalytics() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
}

if (location.hostname === LIVE_HOST) {
  startGoogleAnalytics();
}
