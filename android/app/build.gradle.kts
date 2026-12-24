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
    implementation("androidx.webkit:webkit:1.18.0")
    testImplementation("junit:junit:4.13.2")
    // In Modultests ist das org.json von Android nur eine Attrappe.
    testImplementation("org.json:json:20250517")
}

/** Holt den Ton aus der Web-App, damit es keine zweite Fassung im Repo gibt. */
abstract class WebAssets : DefaultTask() {
    @get:InputFile
    abstract val ding: RegularFileProperty

    @get:OutputDirectory
    abstract val out: DirectoryProperty

    @TaskAction
    fun copy() {
        val dir = out.get().asFile
        dir.deleteRecursively()
        ding.get().asFile.copyTo(dir.resolve("raw/ding.wav"))
    }
}

androidComponents {
    onVariants { variant ->
        val task = tasks.register<WebAssets>("webAssets" + variant.name.replaceFirstChar { it.uppercase() }) {
            ding = layout.projectDirectory.file("../../sounds/ding.wav")
        }
        variant.sources.res?.addGeneratedSourceDirectory(task, WebAssets::out)
    }
}
