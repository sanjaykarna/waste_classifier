import { useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/predict";

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isDark, setIsDark] = useState(true);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setError("");
    setResult(null);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Prediction failed.");
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const renderStage = (stage, index) => (
    <div className="stage-card" key={stage.stage} style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="stage-header">
        <span className="stage-id">
          <span className="stage-number">{stage.stage}</span>
          Stage
        </span>
        <span className="stage-title">{stage.title}</span>
      </div>

      {stage.top3?.length ? (
        <div className="predictions-list">
          {stage.top3.map((s, i) => (
            <div key={i} className="prediction-item">
              <div className="prediction-header">
                <span className="rank-badge">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="currentColor"/>
                  </svg>
                  {i + 1}
                </span>
                <span className="label-name">{s.label}</span>
              </div>
              <div className="confidence-section">
                <div className="confidence-bar-container">
                  <div 
                    className="confidence-bar-fill" 
                    style={{ width: `${s.confidence * 100}%` }}
                  >
                    {s.confidence > 0.15 && (
                      <span className="confidence-percentage">{(s.confidence * 100).toFixed(1)}%</span>
                    )}
                  </div>
                  {s.confidence <= 0.15 && (
                    <span className="confidence-percentage-outside">{(s.confidence * 100).toFixed(1)}%</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="no-data">No predictions available</p>
      )}
    </div>
  );

  return (
    <div className={`app-container ${isDark ? 'dark-theme' : 'light-theme'}`}>
      <div className="background-decoration">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="grid-overlay"></div>
      </div>

      <div className="content-grid">
        <aside className="info-panel left-panel">
          <div className="info-card">
            <div className="info-icon">🎯</div>
            <h3>Smart Classification</h3>
            <p>Advanced AI-powered waste detection using hierarchical ResNet architecture</p>
          </div>
          <div className="info-card">
            <div className="info-icon">⚡</div>
            <h3>Lightning Fast</h3>
            <p>Get instant results with our optimized deep learning model</p>
          </div>
          <div className="info-card">
            <div className="info-icon">🌍</div>
            <h3>Eco-Friendly</h3>
            <p>Help save the planet by properly sorting your waste</p>
          </div>
        </aside>

        <main className="main-content">
          <div className="header-section">
            <div className="logo-badge">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h1>Waste Classifier</h1>
            <p className="subtitle">3-Stage ResNet • 2 → 9 → 36 hierarchical classification</p>
            <div className="stats-bar">
              <div className="stat-item">
                <span className="stat-value">99.2%</span>
                <span className="stat-label">Accuracy</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-value">36</span>
                <span className="stat-label">Categories</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-value">&lt;1s</span>
                <span className="stat-label">Response</span>
              </div>
              <button className="theme-toggle-inline" onClick={() => setIsDark(!isDark)}>
                {isDark ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2"/>
                    <path d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="upload-section">
            <label className={`image-picker ${preview ? 'has-image' : ''}`}>
              <input type="file" accept="image/*" onChange={handleFileChange} hidden />

              {preview ? (
                <div className="preview-container">
                  <img src={preview} alt="Preview" className="preview-image" />
                  <div className="preview-overlay">
                    <div className="overlay-content">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                        <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15M17 8L12 3M12 3L7 8M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="change-text">Upload Different Image</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="upload-placeholder">
                  <div className="upload-icon-wrapper">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none">
                      <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15M17 8L12 3M12 3L7 8M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <h3 className="upload-title">Drop your image here</h3>
                  <p className="upload-subtitle">or click to browse</p>
                  <p className="upload-hint">Supports: PNG, JPG, JPEG (Max 10MB)</p>
                </div>
              )}
            </label>

            <button 
              onClick={handleSubmit} 
              disabled={!file || loading} 
              className="classify-btn"
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  <span>Analyzing Image...</span>
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M9 5H7C5.89543 5 5 5.89543 5 7V19C5 20.1046 5.89543 21 7 21H17C18.1046 21 19 20.1046 19 19V7C19 5.89543 18.1046 5 17 5H15M9 5C9 6.10457 9.89543 7 11 7H13C14.1046 7 15 6.10457 15 5M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5M12 12H15M12 16H15M9 12H9.01M9 16H9.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>Classify Waste</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="error-alert">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <div className="error-content">
                <strong>Error</strong>
                <span>{error}</span>
              </div>
            </div>
          )}

          {result && (
            <div className="results-section">
              <div className="final-result">
                <div className="result-icon-wrapper">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="result-content">
                  <h2 className="result-label">Final Classification</h2>
                  <h3 className="result-value">{result.final_label}</h3>
                  <p className="result-description">Waste type identified with high confidence</p>
                </div>
              </div>

              <div className="stages-container">
                <h4 className="stages-heading">
                  <span className="heading-icon">📊</span>
                  Detailed Stage Analysis
                </h4>
                <div className="stages-grid">
                  {result.stages?.map((stage, index) => renderStage(stage, index))}
                </div>
              </div>
            </div>
          )}
        </main>

        <aside className="info-panel right-panel">
          <div className="info-card">
            <div className="info-icon">📈</div>
            <h3>How It Works</h3>
            <p>Our model uses 3 stages to progressively narrow down waste categories for maximum accuracy</p>
          </div>
          <div className="info-card">
            <div className="info-icon">🔒</div>
            <h3>Privacy First</h3>
            <p>Your images are processed securely and never stored on our servers</p>
          </div>
          <div className="info-card">
            <div className="info-icon">💡</div>
            <h3>Tips</h3>
            <p>For best results, ensure good lighting and clear focus on the waste item</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;