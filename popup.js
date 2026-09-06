function getCleanUrl(fullUrl) {
  // Strip query string (everything from ? onward) and fragments (# onward)
  const url = new URL(fullUrl);
  return url.origin + url.pathname;
}

function getRootUrl(fullUrl) {
  const url = new URL(fullUrl);
  return url.origin + "/";
}

function getFirstParamUrl(fullUrl) {
  const url = new URL(fullUrl);
  const first = url.search.replace(/^\?/, "").split("&")[0];
  if (!first) return null;
  return url.origin + url.pathname + "?" + first;
}

function wireCopy(btn, getValue, status) {
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(getValue());
      status.textContent = "Copied!";
      status.className = "";
      setTimeout(() => { status.textContent = ""; }, 2000);
    } catch {
      status.textContent = "Failed to copy.";
      status.className = "error";
    }
  });
}

async function init() {
  const status = document.getElementById("status");
  const displays = {
    clean: document.getElementById("url-clean"),
    param: document.getElementById("url-param"),
    full: document.getElementById("url-full")
  };
  const copyBtns = {
    clean: document.getElementById("copy-clean"),
    param: document.getElementById("copy-param"),
    full: document.getElementById("copy-full")
  };
  const reloadBtn = document.getElementById("reload-clean");
  const reloadRootBtn = document.getElementById("reload-root");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url) {
    displays.clean.textContent = "No URL available";
    displays.param.textContent = "";
    displays.full.textContent = "";
    Object.values(copyBtns).forEach((b) => { b.disabled = true; });
    reloadBtn.disabled = true;
    reloadRootBtn.disabled = true;
    return;
  }

  const fullUrl = tab.url;
  let cleanUrl;
  let paramUrl;
  let rootUrl;
  try {
    cleanUrl = getCleanUrl(fullUrl);
    paramUrl = getFirstParamUrl(fullUrl);
    rootUrl = getRootUrl(fullUrl);
  } catch {
    cleanUrl = fullUrl;
    paramUrl = null;
    rootUrl = fullUrl;
  }

  displays.clean.textContent = cleanUrl;
  displays.full.textContent = fullUrl;

  if (paramUrl) {
    displays.param.textContent = paramUrl;
  } else {
    displays.param.textContent = "No query parameters";
    displays.param.classList.add("empty");
    copyBtns.param.disabled = true;
  }

  wireCopy(copyBtns.clean, () => cleanUrl, status);
  wireCopy(copyBtns.full, () => fullUrl, status);
  if (paramUrl) wireCopy(copyBtns.param, () => paramUrl, status);

  reloadBtn.addEventListener("click", async () => {
    try {
      await chrome.tabs.update(tab.id, { url: cleanUrl });
      window.close();
    } catch {
      status.textContent = "Failed to reload.";
      status.className = "error";
    }
  });

  reloadRootBtn.addEventListener("click", async () => {
    try {
      await chrome.tabs.update(tab.id, { url: rootUrl });
      window.close();
    } catch {
      status.textContent = "Failed to reload.";
      status.className = "error";
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
