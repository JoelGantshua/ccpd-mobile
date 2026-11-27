
export function createAndroidPdfHtml(): string {
    return `<!DOCTYPE html>
  <html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1"
    />
    <style>
      body {
        margin: 0;
        padding: 0;
        background: #eef1f5;
        font-family: Arial, sans-serif;
      }
  
      #pages {
        padding: 12px;
        text-align: center;
      }
  
      canvas {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 0 auto 12px;
        background: white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.12);
      }
  
      #status {
        padding: 20px;
        text-align: center;
        color: #102b48;
      }
    </style>
  </head>
  <body>
    <div id="status">
      Préparation du lecteur PDF...
    </div>
    <div id="pages"></div>
  </body>
  </html>`;
  }
  