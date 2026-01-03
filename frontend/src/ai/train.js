import * as tf from "@tensorflow/tfjs"
import { createModel } from "./model"

export async function trainModel(series) {
  const model = createModel()

  const xs = []
  const ys = []

  for (let i = 0; i < series.length - 30; i++) {
    xs.push(series.slice(i, i + 30))
    ys.push(series[i + 30])
  }

  const xTensor = tf.tensor(xs).reshape([xs.length, 30, 1])
  const yTensor = tf.tensor(ys)

  await model.fit(xTensor, yTensor, {
    epochs: 20,
    batchSize: 16
  })

  return model
}
