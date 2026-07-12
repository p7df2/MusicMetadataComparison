function search() {
    console.log("Search..");
    const url = $("#searchUrl").val();
    searchMb(url);
}

async function searchMb(url) {
    console.log("calling ", url);
    let limit = 5
    const data = await $.ajax({
        url: url,
        method: "GET",
        headers: {
            "User-Agent": "MusicComparer/1.0"
        },
        dataType: "json",
        // URL Params
        data: {
            fmt: "json",
            limit: limit
        }
    });
    $("#jsonRenderer").text(JSON.stringify(data, null, 4));
}

$(function() {
    $("#searchBtn").on("click", search);
});
