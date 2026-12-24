import java.util.Properties

plugins {
    id("com.android.application")
}

fun properties(file: File) = Properties().apply { file.inputStream().use(::load) }

// Schlüssel und Kennwort liegen außerhalb des Repos. local.properties nennt nur den Weg dorthin;
// ohne diesen Eintrag entsteht ein unsignierter Release-Bau.
val signing = rootProject.file("local.properties").takeIf(File::isFile)
    ?.let { properties(it).getProperty("chad.signing") }?.let(::File)

android {
    namespace = "io.github.waystonecoder.chad"
    compileSdk = 37
    defaultConfig {
        applicationId = "io.github.waystonecoder.chad"
        minSdk = 33
        targetSdk = 37
        versionCode = 2
        versionName = "1.0.0"
    }
    if (signing != null) {
        val key = properties(signing)
        signingConfigs.create("release") {
            storeFile = signing.resolveSibling(key.getProperty("storeFile"))
            storePassword = key.getProperty("storePassword")
            keyAlias = key.getProperty("keyAlias")
            keyPassword = key.getProperty("storePassword")
        }
    }
    buildTypes {
        release { signingConfig = signingConfigs.findByName("release") }
        // Eigener Paketname: So steht der Testbau neben der echten App, deren Daten sonst
        // wegen der anderen Signatur gelöscht werden müssten.
        debug { applicationIdSuffix = ".debug" }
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
