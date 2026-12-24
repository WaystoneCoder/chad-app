plugins {
    id("com.android.application")
}

android {
    namespace = "io.github.waystonecoder.chad"
    compileSdk = 37
    defaultConfig {
        applicationId = "io.github.waystonecoder.chad"
        minSdk = 33
        targetSdk = 37
        versionCode = 1
        versionName = "0.1.0"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.20.0")
    implementation("androidx.activity:activity-ktx:1.13.1")
}

/** Holt Ton und Symbole aus der Web-App, damit es keine zweite Fassung im Repo gibt. */
abstract class WebAssets : DefaultTask() {
    @get:InputFile
    abstract val ding: RegularFileProperty

    @get:InputFile
    abstract val badge: RegularFileProperty

    @get:InputFile
    abstract val icon: RegularFileProperty

    @get:OutputDirectory
    abstract val out: DirectoryProperty

    @TaskAction
    fun copy() {
        val dir = out.get().asFile
        dir.deleteRecursively()
        ding.get().asFile.copyTo(dir.resolve("raw/ding.wav"))
        badge.get().asFile.copyTo(dir.resolve("drawable-xxxhdpi/ic_stat_chad.png"))
        icon.get().asFile.copyTo(dir.resolve("drawable-nodpi/icon_maskable.png"))
    }
}

androidComponents {
    onVariants { variant ->
        val task = tasks.register<WebAssets>("webAssets" + variant.name.replaceFirstChar { it.uppercase() }) {
            ding = layout.projectDirectory.file("../../sounds/ding.wav")
            badge = layout.projectDirectory.file("../../icons/badge-96.png")
            icon = layout.projectDirectory.file("../../icons/icon-maskable-512.png")
        }
        variant.sources.res?.addGeneratedSourceDirectory(task, WebAssets::out)
    }
}
