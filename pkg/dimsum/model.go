package dimsum

// Dimsum merepresentasikan satu item menu dimsum WB Dimsum.
type Dimsum struct {
	ID               string `json:"id"`
	Name             string `json:"name"`
	Price            int    `json:"price"`
	Category         string `json:"category"`
	CategoryLabel    string `json:"category_label"`
	Kicker           string `json:"kicker"`
	PcsLabel         string `json:"pcs_label,omitempty"`
	Badge            string `json:"badge,omitempty"`
	Description      string `json:"description"`
	ShortDescription string `json:"short_description,omitempty"`
	Detail           string `json:"detail"`
	ImageURL         string `json:"image_url"`
	LocalImage       string `json:"local_image"`
	Alt              string `json:"alt"`
	Layout           string `json:"layout"`
	InitialQty       int    `json:"initial_qty"`
}

// CategorySummary merepresentasikan ringkasan kategori menu dimsum.
type CategorySummary struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Count int    `json:"count"`
}

// Filter menampung parameter query opsional untuk pengambilan daftar dimsum.
type Filter struct {
	Category string
	Query    string
}
