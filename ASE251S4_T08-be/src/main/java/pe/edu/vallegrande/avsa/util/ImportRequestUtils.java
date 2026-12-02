package pe.edu.vallegrande.avsa.util;

import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.avsa.dto.ImportResult;
import reactor.core.publisher.Mono;

import java.util.function.Function;

public final class ImportRequestUtils {

    private ImportRequestUtils() {
    }

    public static Mono<ImportResult> importFile(FilePart file,
                                                Function<byte[], Mono<ImportResult>> importer) {
        return FilePartUtils.readBytes(file).flatMap(importer);
    }
}
