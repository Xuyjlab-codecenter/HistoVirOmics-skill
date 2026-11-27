// 单图像处理脚本 - QuPath 0.7.0 headless 适配版
// 用法：QuPath script -i <slide> cell_detection.groovy -a <输出目录> -a <base_name> [-a <组织轮廓.json>]
// 基于用户原脚本改造：去掉硬编码 Windows 路径、兼容 headless（无 project）、超大图轮廓降采样。
// 2026-09-30（TCGA 空白主导切片）：args[2] 给组织轮廓 JSON 时，只在组织注释内做
// 细胞检测（原来 createFullImageAnnotation 让 60–96% 的白玻璃也进检测 → 假细胞 +
// 密度被稀释）。已实测 PositiveCellDetection 只处理「选中对象」。
import javax.imageio.ImageIO
import java.awt.image.BufferedImage
import java.awt.Color
import java.awt.BasicStroke

// args[0] = 输出目录, args[1] = base_name（可选）, args[2] = 组织轮廓 JSON（可选）
def outputDir = args[0]
if (!outputDir) {
    println "错误：缺少输出目录参数"
    return
}
new File(outputDir).mkdirs()
def baseName = args.length > 1 ? args[1] : "qupath_cells"
def tissueJson = args.length > 2 ? args[2] : null

// 1. 获取当前图像数据
def imageData = getCurrentImageData()
if (!imageData) {
    println "错误：没有当前图像数据"
    return
}
def server = imageData.getServer()
if (!server) {
    println "错误：无法获取图像服务器"
    return
}

// 2. 清空对象；有组织轮廓 → 只在组织注释内检测，否则退回全图注释
// 轮廓文件格式（纯文本，QuPath 自带 groovy 无 json 模块）：每行一个环，行内 "x,y x,y ..."
removeAllObjects()
def tissueAnns = []
if (tissueJson) {
    def tf = new File(tissueJson)
    if (tf.exists()) {
        def plane = ImagePlane.getDefaultPlane()
        tf.eachLine { line ->
            def pts = line.trim().split("\\s+")
            if (pts.length >= 4) {
                try {
                    double[] xs = new double[pts.length]
                    double[] ys = new double[pts.length]
                    for (int i = 0; i < pts.length; i++) {
                        def xy = pts[i].split(",")
                        xs[i] = Double.parseDouble(xy[0])
                        ys[i] = Double.parseDouble(xy[1])
                    }
                    def roi = ROIs.createPolygonROI(xs, ys, plane)
                    tissueAnns.add(PathObjects.createAnnotationObject(roi))
                } catch (Exception e) {
                    println "组织轮廓跳过（${e.message}）"
                }
            }
        }
    }
}
if (!tissueAnns.isEmpty()) {
    addObjects(tissueAnns)
    selectObjects(tissueAnns)
    println "组织限制检测：${tissueAnns.size()} 个组织注释（空白玻璃区不入检测）"
} else {
    createFullImageAnnotation(true)
    println "警告：无组织轮廓，退回全图检测"
}

// 3. 设置图像为H&E类型并应用颜色反卷积
println "设置图像类型和颜色反卷积..."
setImageType('BRIGHTFIELD_H_E')
try {
    setColorDeconvolutionStains('{"Name" : "H&E default", "Stain 1" : "Hematoxylin", "Values 1" : "0.6511078257574492 0.7011930431234068 0.29049426072255424", "Stain 2" : "Eosin", "Values 2" : "0.21589893562087106 0.8011960501132093 0.5580972485873467", "Background" : " 255 255 255"}')
} catch (Exception e) {
    println "颜色反卷积设置警告: ${e.message}"
}

// 4. 运行阳性细胞检测
println "运行细胞检测..."
def params = '{"detectionImageBrightfield":"Hematoxylin OD","requestedPixelSizeMicrons":0.5,"backgroundRadiusMicrons":8.0,"backgroundByReconstruction":true,"medianRadiusMicrons":0.0,"sigmaMicrons":1.5,"minAreaMicrons":10.0,"maxAreaMicrons":400.0,"threshold":0.1,"maxBackground":2.0,"watershedPostProcess":true,"cellExpansionMicrons":5.0,"includeNuclei":true,"smoothBoundaries":true,"makeMeasurements":true,"thresholdCompartment":"Nucleus: Eosin OD mean","thresholdPositive1":0.2,"thresholdPositive2":0.4,"thresholdPositive3":0.6000000000000001,"singleThreshold":true}'
runPlugin('qupath.imagej.detect.cells.PositiveCellDetection', params)

// 5. 获取检测结果
def detections = getDetectionObjects()
println "检测到细胞: ${detections.size()} 个"
if (detections.isEmpty()) {
    println "警告：未检测到细胞"
    return
}

// 6. 图像名（headless 无 project，从 server 元数据取）
def imageName = server.getMetadata().getName() ?: "image"
if (!imageName || imageName.isEmpty()) {
    imageName = baseName
}

// 7. 保存测量结果（像素坐标）
println "正在保存测量结果（像素坐标）..."
def txtFile = new File(outputDir, "${baseName}_measurements.txt")
saveMeasurementsManually(detections, server, imageName, txtFile)

// 8. 保存透明轮廓图（超大图自动降采样，避免内存溢出）
println "生成轮廓图..."
def contourFile = new File(outputDir, "${baseName}_contours.png")
saveCellContours(detections, server, contourFile)

// 9. 尝试保存图像数据到项目（headless 无 project 时跳过）
try {
    def entry = getProjectEntry()
    if (entry) {
        entry.saveImageData(imageData)
    }
} catch (Exception e) {
    println "保存项目数据跳过: ${e.message}"
}

println "处理完成: ${imageName}（headless，质心为原始像素坐标）"

// ============== 辅助函数 ==============

def saveMeasurementsManually(detections, server, imageName, outputFile) {
    def writer = outputFile.newWriter()
    def header = "Image\tObject type\tName\tClassification\tParent\tROI\tCentroid X (pixels)\tCentroid Y (pixels)\tNucleus: Area\tNucleus: Perimeter\tNucleus: Circularity\tNucleus: Max caliper\tNucleus: Min caliper\tNucleus: Eccentricity\tNucleus: Hematoxylin OD mean\tNucleus: Hematoxylin OD sum\tNucleus: Hematoxylin OD std dev\tNucleus: Hematoxylin OD max\tNucleus: Hematoxylin OD min\tNucleus: Hematoxylin OD range\tNucleus: Eosin OD mean\tNucleus: Eosin OD sum\tNucleus: Eosin OD std dev\tNucleus: Eosin OD max\tNucleus: Eosin OD min\tNucleus: Eosin OD range\tCell: Area\tCell: Perimeter\tCell: Circularity\tCell: Max caliper\tCell: Min caliper\tCell: Eccentricity\tCell: Hematoxylin OD mean\tCell: Hematoxylin OD std dev\tCell: Hematoxylin OD max\tCell: Hematoxylin OD min\tCell: Eosin OD mean\tCell: Eosin OD std dev\tCell: Eosin OD max\tCell: Eosin OD min\tCytoplasm: Hematoxylin OD mean\tCytoplasm: Hematoxylin OD std dev\tCytoplasm: Hematoxylin OD max\tCytoplasm: Hematoxylin OD min\tCytoplasm: Eosin OD mean\tCytoplasm: Eosin OD std dev\tCytoplasm: Eosin OD max\tCytoplasm: Eosin OD min\tNucleus/Cell area ratio"
    writer.write(header + "\n")

    def measurements = [
        'Nucleus: Area', 'Nucleus: Perimeter', 'Nucleus: Circularity', 'Nucleus: Max caliper',
        'Nucleus: Min caliper', 'Nucleus: Eccentricity',
        'Nucleus: Hematoxylin OD mean', 'Nucleus: Hematoxylin OD sum',
        'Nucleus: Hematoxylin OD std dev', 'Nucleus: Hematoxylin OD max',
        'Nucleus: Hematoxylin OD min', 'Nucleus: Hematoxylin OD range',
        'Nucleus: Eosin OD mean', 'Nucleus: Eosin OD sum',
        'Nucleus: Eosin OD std dev', 'Nucleus: Eosin OD max',
        'Nucleus: Eosin OD min', 'Nucleus: Eosin OD range',
        'Cell: Area', 'Cell: Perimeter', 'Cell: Circularity',
        'Cell: Max caliper', 'Cell: Min caliper', 'Cell: Eccentricity',
        'Cell: Hematoxylin OD mean', 'Cell: Hematoxylin OD std dev',
        'Cell: Hematoxylin OD max', 'Cell: Hematoxylin OD min',
        'Cell: Eosin OD mean', 'Cell: Eosin OD std dev',
        'Cell: Eosin OD max', 'Cell: Eosin OD min',
        'Cytoplasm: Hematoxylin OD mean', 'Cytoplasm: Hematoxylin OD std dev',
        'Cytoplasm: Hematoxylin OD max', 'Cytoplasm: Hematoxylin OD min',
        'Cytoplasm: Eosin OD mean', 'Cytoplasm: Eosin OD std dev',
        'Cytoplasm: Eosin OD max', 'Cytoplasm: Eosin OD min',
        'Nucleus/Cell area ratio'
    ]

    detections.eachWithIndex { detection, i ->
        def roi = detection.getROI()
        def classification = detection.getPathClass()?.toString() ?: "Negative"
        def name = "Cell_" + (i+1)
        def parent = "Annotation"
        def roiType = roi?.getRoiType()?.toString() ?: "Unknown"

        def centroidX = 0.0
        def centroidY = 0.0
        if (roi) {
            centroidX = roi.getCentroidX()
            centroidY = roi.getCentroidY()
        }

        def measureMap = new HashMap<String, Double>()
        try {
            if (detection.hasMeasurements()) {
                def allMeasures = detection.getMeasurementList().getMeasurements()
                allMeasures.each { measure ->
                    measureMap.put(measure.getName(), measure.getValue())
                }
            }
        } catch (Exception e) {
            // 某些对象可能没有测量值，忽略
        }

        def row = [
            imageName, "Cell", name, classification, parent, roiType,
            String.format("%.2f", centroidX), String.format("%.2f", centroidY)
        ]
        measurements.each { measurementName ->
            def value = measureMap.get(measurementName)
            row.add(value != null ? String.format("%.4f", value) : "N/A")
        }
        writer.write(row.join("\t") + "\n")
    }
    writer.close()
    println "测量结果已保存到: ${outputFile.name} (共${detections.size()}个细胞)"
}

def saveCellContours(detections, server, outputFile) {
    int w = server.getWidth()
    int h = server.getHeight()
    if (w <= 0 || h <= 0) return

    // 超大图降采样，避免内存溢出
    double scale = 1.0
    int maxDim = Math.max(w, h)
    if (maxDim > 20000) {
        scale = 20000.0 / maxDim
    }
    int drawW = Math.max(1, (int)(w * scale))
    int drawH = Math.max(1, (int)(h * scale))

    def image = new BufferedImage(drawW, drawH, BufferedImage.TYPE_INT_ARGB)
    def g = image.createGraphics()
    g.composite = java.awt.AlphaComposite.Clear
    g.fillRect(0, 0, drawW, drawH)
    g.composite = java.awt.AlphaComposite.SrcOver
    if (scale < 1.0) {
        g.scale(scale, scale)
    }
    g.stroke = new BasicStroke(Math.max(1.0f, (float)(1.0/scale)))

    detections.each { detection ->
        try {
            def roi = detection.getROI()
            if (roi) {
                def pathClass = detection.getPathClass()
                g.color = (pathClass && pathClass.toString().contains("Positive")) ? Color.RED : Color.BLUE
                g.draw(roi.getShape())
            }
        } catch (Exception ignore) {}
    }
    g.dispose()
    try {
        ImageIO.write(image, "PNG", outputFile)
        println "轮廓图已保存: ${outputFile.name}"
    } catch (Exception e) {
        println "保存轮廓图时出错: ${e.message}"
    }
}
