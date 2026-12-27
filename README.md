# Juegos para la cola

Doce juegos de grupo para el móvil. La web es estática (GitHub Pages). Los grupos y resultados se guardan en DynamoDB a través de `servidor/index.py`, y el duelo en directo a través de `servidor/directo.py`, y la mezcla en directo (`mezcla.js`) a través de `servidor/mezcla.py` (pila de CloudFormation `juegos-cola`, eu-central-1). Las preguntas están en `datos.js`.
