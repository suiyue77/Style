import AppKit
import AVFoundation
import Foundation
import ImageIO
import Photos
import UniformTypeIdentifiers

func failure(_ message: String) -> NSError {
    NSError(domain: "Style Live Photo", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
}

func pair(still: URL, movie: URL, destination: URL) throws {
    let identifier = UUID().uuidString
    let imageURL = destination.appendingPathExtension("jpg")
    let videoURL = destination.appendingPathExtension("mov")

    guard let source = CGImageSourceCreateWithURL(still as CFURL, nil),
          let image = CGImageDestinationCreateWithURL(imageURL as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else {
        throw failure("Could not open the still image.")
    }
    let tags: [String: Any] = [kCGImagePropertyMakerAppleDictionary as String: ["17": identifier],
                               kCGImageDestinationLossyCompressionQuality as String: 0.96]
    CGImageDestinationAddImageFromSource(image, source, 0, tags as CFDictionary)
    guard CGImageDestinationFinalize(image) else { throw failure("Could not write the JPEG.") }

    let asset = AVURLAsset(url: movie)
    let reader = try AVAssetReader(asset: asset)
    let writer = try AVAssetWriter(outputURL: videoURL, fileType: .mov)
    let id = AVMutableMetadataItem()
    id.identifier = .quickTimeMetadataContentIdentifier
    id.dataType = kCMMetadataBaseDataType_UTF8 as String
    id.value = identifier as NSString
    writer.metadata = [id]

    let marker = AVMutableMetadataItem()
    marker.keySpace = .quickTimeMetadata
    marker.key = "com.apple.quicktime.still-image-time" as NSString
    marker.dataType = kCMMetadataBaseDataType_SInt8 as String
    marker.value = NSNumber(value: Int8(0))
    var description: CMMetadataFormatDescription?
    let specification = [
        kCMMetadataFormatDescriptionMetadataSpecificationKey_Identifier as String: "mdta/com.apple.quicktime.still-image-time",
        kCMMetadataFormatDescriptionMetadataSpecificationKey_DataType as String: kCMMetadataBaseDataType_SInt8 as String
    ]
    let result = CMMetadataFormatDescriptionCreateWithMetadataSpecifications(
        allocator: kCFAllocatorDefault, metadataType: kCMMetadataFormatType_Boxed,
        metadataSpecifications: [specification] as CFArray, formatDescriptionOut: &description
    )
    guard result == noErr, let description else { throw failure("Could not create the key-photo metadata track.") }
    let metadata = AVAssetWriterInput(mediaType: .metadata, outputSettings: nil, sourceFormatHint: description)
    let adaptor = AVAssetWriterInputMetadataAdaptor(assetWriterInput: metadata)
    writer.add(metadata)

    let tracks = asset.tracks.filter { $0.mediaType == .video || $0.mediaType == .audio }
    guard tracks.contains(where: { $0.mediaType == .video }) else { throw failure("The movie has no video track.") }
    let streams = try tracks.map { track -> (AVAssetReaderTrackOutput, AVAssetWriterInput) in
        let output = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
        let format = track.formatDescriptions.first.map { $0 as! CMFormatDescription }
        let input = AVAssetWriterInput(mediaType: track.mediaType, outputSettings: nil, sourceFormatHint: format)
        guard reader.canAdd(output), writer.canAdd(input) else {
            throw failure("The movie contains a track that cannot be written into a Live Photo.")
        }
        reader.add(output)
        writer.add(input)
        return (output, input)
    }

    guard reader.startReading(), writer.startWriting() else { throw reader.error ?? writer.error ?? failure("Could not start pairing.") }
    writer.startSession(atSourceTime: .zero)
    guard adaptor.append(AVTimedMetadataGroup(items: [marker], timeRange: CMTimeRange(
        start: CMTime(value: 1, timescale: 1), duration: CMTime(value: 1, timescale: 24)
    ))) else { throw writer.error ?? failure("Could not write the key-photo time.") }
    metadata.markAsFinished()

    let done = DispatchGroup()
    for (index, stream) in streams.enumerated() {
        let (output, input) = stream
        done.enter()
        input.requestMediaDataWhenReady(on: DispatchQueue(label: "style.live-photo.\(index)")) {
            while input.isReadyForMoreMediaData {
                guard let sample = output.copyNextSampleBuffer(), input.append(sample) else {
                    input.markAsFinished()
                    done.leave()
                    return
                }
            }
        }
    }
    guard done.wait(timeout: .now() + 30) == .success else { throw failure("Movie pairing timed out.") }
    guard reader.status == .completed else { throw reader.error ?? failure("Could not read all movie samples.") }
    let finalized = DispatchSemaphore(value: 0)
    writer.finishWriting { finalized.signal() }
    guard finalized.wait(timeout: .now() + 30) == .success, writer.status == .completed else {
        throw writer.error ?? failure("Could not finalize the paired movie.")
    }
}

func verify(_ prefix: URL) throws {
    let urls = [prefix.appendingPathExtension("jpg"), prefix.appendingPathExtension("mov")]
    guard let still = NSImage(contentsOf: urls[0]) else { throw failure("Could not read the paired JPEG.") }
    var outcome: Result<CGSize, Error>?
    PHLivePhoto.request(withResourceFileURLs: urls, placeholderImage: nil, targetSize: still.size, contentMode: .aspectFit) { photo, info in
        if info[PHLivePhotoInfoIsDegradedKey] as? Bool == true { return }
        if let photo {
            outcome = .success(photo.size)
        } else {
            outcome = .failure(info[PHLivePhotoInfoErrorKey] as? Error ?? failure("PhotoKit rejected the pair."))
        }
    }
    let deadline = Date().addingTimeInterval(15)
    while outcome == nil && Date() < deadline {
        _ = RunLoop.current.run(mode: .default, before: Date().addingTimeInterval(0.05))
    }
    guard let outcome else { throw failure("PhotoKit verification timed out.") }
    _ = try outcome.get()
    print("\(prefix.lastPathComponent): PhotoKit opened the Live Photo pair")
}

do {
    let args = CommandLine.arguments.dropFirst()
    if args.count == 2, args.first == "--verify", let path = args.last {
        try verify(URL(fileURLWithPath: path))
    } else if args.count == 3 {
        let files = args.map { URL(fileURLWithPath: $0) }
        try pair(still: files[0], movie: files[1], destination: files[2])
    } else {
        throw failure("Usage: make-live-photo STILL MOVIE OUTPUT_PREFIX or make-live-photo --verify PREFIX")
    }
} catch {
    FileHandle.standardError.write(Data("\(error.localizedDescription)\n".utf8))
    exit(1)
}
