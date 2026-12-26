// usage: cut <input> <output.png> <clean px> [preview.png]
// Keeps the subject macOS finds in the image, on a transparent background of the same size.
import CoreImage
import Foundation
import Vision

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(Data("\(message)\n".utf8))
  exit(1)
}

let args = Array(CommandLine.arguments.dropFirst())
guard args.count >= 3, let clean = Double(args[2]) else {
  fail("usage: cut <input> <output.png> <clean px> [preview.png]")
}
let input = URL(fileURLWithPath: args[0])
let output = URL(fileURLWithPath: args[1])

// Shrinking the shape erases anything thinner than `clean`; growing it back restores the rest.
// It grows a little further than it shrank, so sharp tips survive, and never past the original edge.
func withoutStrands(_ cutout: CIImage) -> CIImage {
  let radius = clean / 2
  let shape = cutout.applyingFilter(
    "CIColorMatrix",
    parameters: [
      "inputRVector": CIVector(x: 0, y: 0, z: 0, w: 1),
      "inputGVector": CIVector(x: 0, y: 0, z: 0, w: 1),
      "inputBVector": CIVector(x: 0, y: 0, z: 0, w: 1),
      "inputAVector": CIVector(x: 0, y: 0, z: 0, w: 0),
      "inputBiasVector": CIVector(x: 0, y: 0, z: 0, w: 1),
    ])
  let solid = shape.clampedToExtent()
    .applyingFilter("CIMorphologyMinimum", parameters: ["inputRadius": radius])
    .applyingFilter("CIMorphologyMaximum", parameters: ["inputRadius": radius + 3])
    .cropped(to: cutout.extent)
  return cutout.applyingFilter(
    "CIBlendWithMask",
    parameters: [
      "inputBackgroundImage": CIImage(color: .clear).cropped(to: cutout.extent),
      "inputMaskImage": solid,
    ])
}

let handler = VNImageRequestHandler(url: input)
let request = VNGenerateForegroundInstanceMaskRequest()

do {
  try handler.perform([request])
  guard let found = request.results?.first else { fail("No subject found in \(input.path)") }
  let buffer = try found.generateMaskedImage(
    ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: false)
  let subject = CIImage(cvPixelBuffer: buffer)
  let cutout = clean > 0 ? withoutStrands(subject) : subject
  let context = CIContext()
  let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!

  func write(_ image: CIImage, to url: URL) throws {
    try context.writePNGRepresentation(of: image, to: url, format: .RGBA8, colorSpace: sRGB)
  }

  try write(cutout, to: output)
  if args.count > 3 {
    let pink = CIImage(color: CIColor(red: 0.85, green: 0.1, blue: 0.5)).cropped(to: cutout.extent)
    try write(cutout.composited(over: pink), to: URL(fileURLWithPath: args[3]))
  }
  print("\(Int(cutout.extent.width)) × \(Int(cutout.extent.height)) px")
} catch {
  fail("Could not cut \(input.path): \(error.localizedDescription)")
}
