from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import os
import warnings
import logging
import tensorflow as tf  

app = Flask(__name__)
CORS(app)

np.set_printoptions(suppress=True)
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2" 
warnings.filterwarnings("ignore", category=UserWarning)
logging.basicConfig(level=logging.DEBUG)

def load_model():
    try:
        interpreter = tf.lite.Interpreter(model_path="api/model/accelerometer_model.tflite")
        interpreter.allocate_tensors()  
        binary_class_names = [
            'runFall',
            'downSit',
            'freeFall',
            'runSit',
            'walkFall',
            'walkSit'
        ]
        return interpreter, binary_class_names
    except Exception as e:
        logging.debug(f"Error loading TFLite model: {e}")
        return None, None

@app.route('/', methods=['GET'])
def home():
    return 'Welcome to the Accelerometer Prediction Service!'

@app.route('/api/predict', methods=['POST'])
def make_prediction():
    try:
        interpreter, binary_class_names = load_model()
        if interpreter is None or binary_class_names is None:
            return jsonify({"error": "Model loading failed"}), 500

        data = request.get_json()
        if not data or 'features' not in data:
            return jsonify({"error": "No features provided"}), 400
        
        features = data['features']
        if not isinstance(features, list) or not all(isinstance(x, (int, float)) for x in features):
            return jsonify({"error": "Features must be a list of numbers"}), 400

        input_details = interpreter.get_input_details()
        output_details = interpreter.get_output_details()

        input_data = np.array([features], dtype=np.float32) 
        if input_data.shape[1] != input_details[0]['shape'][1]:
            return jsonify({"error": f"Expected {input_details[0]['shape'][1]} features, got {len(features)}"}), 400

        interpreter.set_tensor(input_details[0]['index'], input_data)

        interpreter.invoke()

        output_data = interpreter.get_tensor(output_details[0]['index']) 

        max_index = np.argmax(output_data[0])
        predicted_label = binary_class_names[max_index]
        confidence = float(output_data[0][max_index])

        return jsonify({
            "prediction": predicted_label,
            "confidence": confidence
        })

    except Exception as e:
        logging.debug(f"Prediction error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)